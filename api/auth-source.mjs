/**
 * Google OAuth（Gmail 登录注册）骨架 + 用户来源聚合计数。
 * 密钥只走环境变量，不写代码、不发对话：
 *   GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET
 *   GOOGLE_REDIRECT_URI（默认 https://dajiantai-api.onrender.com/v1/auth/google/callback）
 *   SITE_ORIGIN（默认 https://dajiantai.onrender.com）
 * 未配置时 status 返回 configured:false，前端诚实显示未开通，start 返回 503。
 * 来源记录只做聚合计数：utm_source/medium/campaign、referrer 主机名、落地页路径、注册来源；
 * 不存 IP、不存指纹、不存个人信息。内存计数，服务重启清零（持久性限制，见回报）。
 */
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export function googleConfig(env = process.env) {
  const clientId = env.GOOGLE_CLIENT_ID || "";
  const clientSecret = env.GOOGLE_CLIENT_SECRET || "";
  return {
    configured: Boolean(clientId && clientSecret),
    clientId,
    clientSecret,
    redirectUri: env.GOOGLE_REDIRECT_URI || "https://dajiantai-api.onrender.com/v1/auth/google/callback",
    siteOrigin: env.SITE_ORIGIN || "https://dajiantai.onrender.com",
  };
}

export function googleStartUrl(cfg, state) {
  const u = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  u.searchParams.set("client_id", cfg.clientId);
  u.searchParams.set("redirect_uri", cfg.redirectUri);
  u.searchParams.set("response_type", "code");
  u.searchParams.set("scope", "openid email profile");
  u.searchParams.set("state", state);
  return u.toString();
}

export const newState = () => randomBytes(16).toString("hex");

export function sessionCookie(cfg, email) {
  const payload = Buffer.from(JSON.stringify({ email, ts: Date.now() })).toString("base64url");
  const sig = createHmac("sha256", cfg.clientSecret).update(payload).digest("base64url");
  return `djt_session=${payload}.${sig}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=604800`;
}

export async function googleCallback(cfg, code, fetchFn = fetch) {
  const tokenRes = await fetchFn("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code, client_id: cfg.clientId, client_secret: cfg.clientSecret,
      redirect_uri: cfg.redirectUri, grant_type: "authorization_code",
    }),
  });
  if (!tokenRes.ok) throw new Error("google_token_exchange_failed");
  const token = await tokenRes.json();
  const infoRes = await fetchFn("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { Authorization: `Bearer ${token.access_token}` },
  });
  if (!infoRes.ok) throw new Error("google_userinfo_failed");
  const info = await infoRes.json();
  return { email: info.email || "", emailVerified: Boolean(info.email_verified) };
}

// ---- 来源聚合 ----
const clean = (v, max = 64) => String(v || "").trim().toLowerCase().replace(/[^a-z0-9._\-/]/g, "").slice(0, max);
export function sanitizeSourceHit(body = {}) {
  let referrerHost = "";
  try { referrerHost = body.referrer ? new URL(String(body.referrer)).hostname : ""; } catch { referrerHost = ""; }
  return {
    utm_source: clean(body.utm_source) || "(none)",
    utm_medium: clean(body.utm_medium) || "(none)",
    utm_campaign: clean(body.utm_campaign) || "(none)",
    referrer_host: clean(referrerHost, 80) || "(direct)",
    landing: clean(String(body.landing || "/").split("?")[0], 80) || "/",
    signup_source: clean(body.signup_source) || "(none)",
  };
}

export class SourceCounter {
  constructor() { this.counts = new Map(); this.total = 0; }
  hit(body) {
    const s = sanitizeSourceHit(body);
    this.total += 1;
    for (const [dim, val] of Object.entries(s)) {
      const key = `${dim}:${val}`;
      this.counts.set(key, (this.counts.get(key) || 0) + 1);
    }
    return s;
  }
  stats() {
    const out = { total: this.total, since: "process_start", persistent: false };
    for (const [key, n] of this.counts) {
      const [dim, ...rest] = key.split(":");
      (out[dim] ||= {})[rest.join(":")] = n;
    }
    return out;
  }
}
export { timingSafeEqual };
