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
import { clientsFromEnv } from "./intent-models.mjs";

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

function sendError(res, error) {
  if (error instanceof ApiError) {
    sendJson(res, error.status, {
      error: { code: error.code, message: error.message, ...(error.details ? { details: error.details } : {}) },
    });
  } else {
    sendJson(res, 500, { error: { code: "internal_error", message: "Internal error." } });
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
      });
      return;
    }
    if (req.method === "GET" && url.pathname === "/v1/rule-packs") {
      const lang = url.searchParams.get("lang") === "en" ? "en" : "zh";
      sendJson(res, 200, { rule_packs: rulePacksInfo(lang) });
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
    sendError(res, error);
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
