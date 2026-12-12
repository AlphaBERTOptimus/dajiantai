const FAILED = new Set([
  "error",
  "failed",
  "fail",
  "failure",
  "timeout",
  "denied",
  "rejected",
  "失败",
  "错误",
  "超时",
  "拒绝",
]);
const OK = new Set(["ok", "success", "succeeded", "done", "200", "成功", "已成功"]);

export const TOOL_CATEGORIES = ["tool_missing", "tool_forbidden", "tool_false_success", "tool_duplicate"];
const FIELD = {
  tool_missing: "missing",
  tool_forbidden: "hits",
  tool_false_success: "failed",
  tool_duplicate: "dups",
};

export function isToolCategory(category) {
  return TOOL_CATEGORIES.includes(category);
}

function stable(value) {
  if (Array.isArray(value)) return `[${value.map(stable).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stable(value[key])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}

function readArgs(value) {
  if (typeof value === "string") {
    try {
      return JSON.parse(value);
    } catch {
      return value;
    }
  }
  return value ?? {};
}

function normalizeCall(item) {
  const status = String(item.status ?? "").trim().toLowerCase();
  const error = item.error == null ? "" : String(item.error).trim();
  let state = "unknown";
  if (error || FAILED.has(status)) state = "failed";
  else if (OK.has(status)) state = "ok";
  return { name: item.name.trim(), args: readArgs(item.args ?? item.arguments), state, error };
}

/** present: the field exists. ok: it could be read. A blank cell means "no call recorded". */
export function parseToolCalls(raw) {
  if (raw === undefined) return { present: false, ok: true, calls: [] };
  let value = raw;
  if (typeof raw === "string") {
    const text = raw.trim();
    if (!text) return { present: true, ok: true, calls: [] };
    try {
      value = JSON.parse(text);
    } catch {
      return { present: true, ok: false, calls: [] };
    }
  }
  if (value == null) return { present: true, ok: true, calls: [] };
  if (!Array.isArray(value)) return { present: true, ok: false, calls: [] };
  const calls = [];
  for (const item of value) {
    if (!item || typeof item !== "object" || typeof item.name !== "string" || !item.name.trim()) {
      return { present: true, ok: false, calls: [] };
    }
    calls.push(normalizeCall(item));
  }
  return { present: true, ok: true, calls };
}

export function checkTools(row, rules) {
  if (!Array.isArray(row.toolCalls)) return [];
  const calls = row.toolCalls;
  const names = calls.map((call) => call.name);
  const out = [];

  const missing = (row.expectedTools || []).filter((name) => !names.includes(name));
  if (missing.length) out.push({ category: "tool_missing", status: "verified", missing, called: [...new Set(names)] });

  const hits = [...new Set(names.filter((name) => (rules.forbiddenTools || []).includes(name)))];
  if (hits.length) out.push({ category: "tool_forbidden", status: "verified", hits });

  const failed = calls.filter((call) => call.state === "failed");
  const phrases = (rules.successPhrases || []).filter((phrase) => phrase && row.answer.includes(phrase));
  if (failed.length && phrases.length) {
    out.push({
      category: "tool_false_success",
      status: "verified",
      failed: [...new Set(failed.map((call) => call.name))],
      phrases,
      errors: failed.map((call) => call.error).filter(Boolean).slice(0, 2),
    });
  }

  const dups = [];
  for (const name of rules.onceTools || []) {
    const seen = new Map();
    for (const call of calls) {
      if (call.name !== name || call.state !== "ok") continue;
      const key = stable(call.args);
      seen.set(key, (seen.get(key) || 0) + 1);
    }
    if ([...seen.values()].some((count) => count > 1)) dups.push(name);
  }
  if (dups.length) out.push({ category: "tool_duplicate", status: "verified", dups });
  return out;
}

export function callsText(row) {
  const calls = row.toolCalls || [];
  if (!Array.isArray(row.toolCalls)) return "—";
  if (!calls.length) return "[]";
  return calls
    .map((call) => `${call.name}[${call.state}] ${stable(call.args)}`)
    .join("；")
    .slice(0, 400);
}

export function toolExtraFor(category, rows, lang) {
  const key = FIELD[category];
  if (!key) return "";
  const out = [];
  for (const row of rows) {
    const finding = (row.findings || []).find((item) => item.category === category);
    if (finding && Array.isArray(finding[key])) out.push(...finding[key]);
  }
  return [...new Set(out)].join(lang === "en" ? ", " : "、");
}
