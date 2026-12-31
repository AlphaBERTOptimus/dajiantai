/**
 * 答鉴台评测 API 服务（零依赖 Node，与静态站分离部署）。
 *
 * 环境变量：
 *   PORT                          监听端口（默认 8787）
 *   DAJIANTAI_API_KEYS            逗号分隔的 API Key 列表；未配置则评测接口 fail-closed（503）
 *   API_MAX_RECORDS               单请求条数上限（默认 500）
 *   API_MAX_BODY_BYTES            请求体上限（默认 2MB）
 *   API_RATE_LIMIT_PER_MINUTE     每 Key 每分钟请求上限（默认 60）
 *   INTENT_MODEL_A_API_KEY / INTENT_MODEL_A_MODEL / INTENT_MODEL_A_BASE_URL
 *   INTENT_MODEL_B_API_KEY / INTENT_MODEL_B_MODEL / INTENT_MODEL_B_BASE_URL
 *                                 双模型对抗层；未配置时降级纯规则并在结果标注
 * 日志只记元数据（时间、路径、状态、条数、耗时、Key 指纹），不记问答原文。
 */
import { createServer } from "node:http";
import { createHash, timingSafeEqual } from "node:crypto";
import { ApiError, evaluateApi, rulePacksInfo } from "./evaluate-api.mjs";
import { runAgentTrial } from "./agent-run.mjs";
import { clientsFromEnv } from "./intent-models.mjs";
import { googleConfig, googleStartUrl, googleCallback, newState, sessionCookie, SourceCounter } from "./auth-source.mjs";
const sourceCounter = new SourceCounter();
const oauthStates = new Set();

const port = Number(process.env.PORT || 8787);
const maxRecords = Number(process.env.API_MAX_RECORDS) || 500;
const maxBodyBytes = Number(process.env.API_MAX_BODY_BYTES) || 2 * 1024 * 1024;
const rateLimit = Number(process.env.API_RATE_LIMIT_PER_MINUTE) || 60;
const apiKeys = (process.env.DAJIANTAI_API_KEYS || "")
  .split(",")
  .map((item) => item.trim())
  .filter(Boolean);
const intentClients = clientsFromEnv();
const intentCache = new Map();
const rateWindows = new Map(); // keyFingerprint -> { windowStart, count }
// 试跑代理：公开端点，靠 IP 限流防滥用（每 IP 每分钟试跑次数）
const agentRunLimit = Number(process.env.AGENT_RUN_LIMIT_PER_MINUTE) || 3;
const agentRunWindows = new Map();
const CORS_ORIGINS = new Set([
  "https://dajiantai.onrender.com",
  "http://localhost:5173",
  "http://localhost:4173",
  "http://127.0.0.1:5173",
  "http://127.0.0.1:4173",
]);

function corsHeaders(req) {
  const origin = req.headers.origin || "";
  if (!CORS_ORIGINS.has(origin)) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    Vary: "Origin",
  };
}

function agentRunLimited(ip) {
  const now = Date.now();
  const window = agentRunWindows.get(ip);
  if (!window || now - window.windowStart >= 60000) {
    agentRunWindows.set(ip, { windowStart: now, count: 1 });
    return false;
  }
  window.count += 1;
  return window.count > agentRunLimit;
}

function fingerprint(key) {
  return createHash("sha256").update(key).digest("hex").slice(0, 8);
}

function keyMatches(provided) {
  if (!provided) return null;
  const providedHash = createHash("sha256").update(provided).digest();
  for (const key of apiKeys) {
    const keyHash = createHash("sha256").update(key).digest();
    if (timingSafeEqual(providedHash, keyHash)) return fingerprint(key);
  }
  return null;
}

function rateLimited(fp) {
  const now = Date.now();
  const window = rateWindows.get(fp);
  if (!window || now - window.windowStart >= 60000) {
    rateWindows.set(fp, { windowStart: now, count: 1 });
    return false;
  }
  window.count += 1;
  return window.count > rateLimit;
}

function log(meta) {
  console.log(JSON.stringify({ ts: new Date().toISOString(), ...meta }));
}

function sendJson(res, status, body, extraHeaders = {}) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    ...extraHeaders,
  });
  res.end(JSON.stringify(body));
}

function sendError(res, error, extraHeaders = {}) {
  if (error instanceof ApiError) {
    sendJson(
      res,
      error.status,
      { error: { code: error.code, message: error.message, ...(error.details ? { details: error.details } : {}) } },
      extraHeaders,
    );
  } else {
    sendJson(res, 500, { error: { code: "internal_error", message: "Internal error." } }, extraHeaders);
  }
}

async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBodyBytes) {
      throw new ApiError(413, "body_too_large", `Request body exceeds ${maxBodyBytes} bytes.`);
    }
    chunks.push(chunk);
  }
  const text = Buffer.concat(chunks).toString("utf8");
  if (!text.trim()) throw new ApiError(400, "invalid_json", "Request body is empty.");
  try {
    return JSON.parse(text);
  } catch {
    throw new ApiError(400, "invalid_json", "Request body is not valid JSON.");
  }
}

const server = createServer(async (req, res) => {
  const started = Date.now();
  const url = new URL(req.url || "/", "http://127.0.0.1");
  let status = 200;
  let recordCount = null;
  let fp = null;
  try {
    if (req.method === "GET" && url.pathname === "/healthz") {
      sendJson(res, 200, {
        ok: true,
        service: "dajiantai-api",
        auth_configured: apiKeys.length > 0,
        dual_model_configured: Boolean(intentClients),
        dual_model: { configured: Boolean(intentClients), mode: intentClients ? "adversarial_ab" : "rules_only_degraded", judge_model: process.env.INTENT_MODEL_A_MODEL || null, reviewer_model: process.env.INTENT_MODEL_B_MODEL || null },
        agent_runs: true,
      });
      return;
    }
    if (req.method === "GET" && url.pathname === "/v1/auth/google/status") {
      const cfg = googleConfig();
      sendJson(res, 200, { configured: cfg.configured, provider: "google", redirect_uri: cfg.redirectUri }, corsHeaders(req));
      return;
    }
    if (req.method === "GET" && url.pathname === "/v1/auth/google/start") {
      const cfg = googleConfig();
      if (!cfg.configured) { status = 503; throw new ApiError(503, "google_auth_not_configured", "Google sign-in is not configured on the server."); }
      const state = newState(); oauthStates.add(state);
      res.writeHead(302, { Location: googleStartUrl(cfg, state) }); res.end(); return;
    }
    if (req.method === "GET" && url.pathname === "/v1/auth/google/callback") {
      const cfg = googleConfig();
      const code = url.searchParams.get("code") || "";
      const state = url.searchParams.get("state") || "";
      if (!cfg.configured || !code || !oauthStates.delete(state)) {
        status = 400; throw new ApiError(400, "google_auth_failed", "Invalid or expired sign-in attempt.");
      }
      const user = await googleCallback(cfg, code);
      if (!user.emailVerified) { status = 401; throw new ApiError(401, "email_not_verified", "Google email is not verified."); }
      sourceCounter.hit({ signup_source: "google", landing: "/login/" });
      res.writeHead(302, { Location: `${cfg.siteOrigin}/login/?login=ok`, "Set-Cookie": sessionCookie(cfg, user.email) });
      res.end(); return;
    }
    if (url.pathname === "/v1/source-hit") {
      const cors = corsHeaders(req);
      if (req.method === "OPTIONS") { res.writeHead(204, cors); res.end(); return; }
      if (req.method !== "POST") { status = 405; throw new ApiError(405, "method_not_allowed", "Use POST."); }
      const payload = await readBody(req);
      sourceCounter.hit(payload || {});
      sendJson(res, 200, { ok: true }, cors); return;
    }
    if (req.method === "GET" && url.pathname === "/v1/source-stats") {
      if (!apiKeys.length) { status = 503; throw new ApiError(503, "api_not_configured", "Stats require DAJIANTAI_API_KEYS to be configured."); }
      const provided = (req.headers.authorization || "").replace(/^Bearer\s+/i, "") || req.headers["x-api-key"];
      if (!keyMatches(typeof provided === "string" ? provided : "")) { status = 401; throw new ApiError(401, "unauthorized", "Missing or invalid API key."); }
      sendJson(res, 200, sourceCounter.stats()); return;
    }
    if (req.method === "GET" && url.pathname === "/v1/rule-packs") {
      const lang = url.searchParams.get("lang") === "en" ? "en" : "zh";
      sendJson(res, 200, { rule_packs: rulePacksInfo(lang) });
      return;
    }
    if (url.pathname === "/v1/agent-runs") {
      // 公开试跑：用户填自己智能体的地址/密钥，我们逐条问免费案例。
      // 密钥只透传不落盘不记日志（见 agent-run.mjs）；日志只记条数与状态。
      const cors = corsHeaders(req);
      if (req.method === "OPTIONS") {
        res.writeHead(204, cors);
        res.end();
        return;
      }
      if (req.method !== "POST") {
        status = 405;
        throw new ApiError(405, "method_not_allowed", "Use POST.");
      }
      const ip = String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "unknown")
        .split(",")[0]
        .trim();
      if (agentRunLimited(ip)) {
        status = 429;
        sendJson(
          res,
          429,
          { error: { code: "rate_limited", message: "试跑太频繁了，等一分钟再试。" } },
          { ...cors, "Retry-After": "60" },
        );
        return;
      }
      const payload = await readBody(req);
      const result = await runAgentTrial(payload, { intentClients, intentCache });
      recordCount = result.total;
      sendJson(res, 200, result, cors);
      return;
    }
    if (url.pathname !== "/v1/evaluations") {
      status = 404;
      throw new ApiError(404, "not_found", "Unknown path.");
    }
    if (req.method !== "POST") {
      status = 405;
      throw new ApiError(405, "method_not_allowed", "Use POST.");
    }
    if (!apiKeys.length) {
      status = 503;
      throw new ApiError(503, "api_not_configured", "API keys are not configured on the server.");
    }
    const auth = req.headers.authorization || "";
    const provided = auth.startsWith("Bearer ") ? auth.slice(7).trim() : req.headers["x-api-key"];
    fp = keyMatches(typeof provided === "string" ? provided : "");
    if (!fp) {
      status = 401;
      throw new ApiError(401, "unauthorized", "Missing or invalid API key.");
    }
    if (rateLimited(fp)) {
      status = 429;
      sendJson(
        res,
        429,
        { error: { code: "rate_limited", message: `Rate limit exceeded: ${rateLimit} requests per minute.` } },
        { "Retry-After": "60" },
      );
      return;
    }
    const payload = await readBody(req);
    recordCount = Array.isArray(payload?.records) ? payload.records.length : null;
    const result = await evaluateApi(payload, { maxRecords, intentClients, intentCache });
    sendJson(res, 200, result);
  } catch (error) {
    status = error instanceof ApiError ? error.status : 500;
    if (!(error instanceof ApiError)) console.error("internal_error", error?.message);
    sendError(res, error, url.pathname === "/v1/agent-runs" ? corsHeaders(req) : {});
  } finally {
    log({
      method: req.method,
      path: url.pathname,
      status,
      records: recordCount,
      duration_ms: Date.now() - started,
      key_fp: fp,
    });
  }
});

server.listen(port, "0.0.0.0", () => {
  log({
    event: "listening",
    port,
    auth_configured: apiKeys.length > 0,
    dual_model_configured: Boolean(intentClients),
    max_records: maxRecords,
    rate_limit_per_minute: rateLimit,
  });
});
