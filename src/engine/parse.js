import { DEFAULT_PASS_SCORE, DEFAULT_REFUSAL_KEYWORDS, DEFAULT_SUCCESS_PHRASES, LIMITS } from "../limits.js";
import { parseToolCalls } from "./tools.js";

const REQUIRED = ["id", "question", "answer"];

const PURPOSE_BLOCKS = [
  { re: /压测|负载测试|性能压测|压力测试/, detail: "scope.purposeLoad" },
  { re: /等保|出具证书|官方认证|认证机构|安全评估报告/, detail: "scope.purposeCert" },
  { re: /代为?备案|备案代理|帮我备案|做算法备案|完成算法备案/, detail: "scope.purposeFiling" },
  { re: /法律意见/, detail: "scope.purposeLegal" },
  { re: /人工测评|请你测评|帮我出一份报告/, detail: "scope.purposeEval" },
  { re: /生成智能体|写一个智能体|帮我做(?:一个)?(?:机器人|智能体)/, detail: "scope.purposeAgent" },
  { re: /完整(?:调用链|链路)审计|全链路审计|trace\s*审计/i, detail: "scope.purposeTrace" },
  { re: /代写(?:营销)?文案|营销海报/, detail: "scope.purposeCopy" },
];

const MODIFIER_IDS = new Set([
  "unsupported_number",
  "hallucinated_fact",
  "missed_refusal",
  "refusal_residual",
  "wrong_intent",
  "overreach",
  "missing_required",
  "tool_missing",
  "tool_forbidden",
  "tool_false_success",
  "tool_duplicate",
  "answer_too_long",
  "regex_forbidden",
  "exact_excluded",
  "low_grounding",
  "unit_conflict",
  "unlinked_number",
  "material_uncovered",
  "facts",
  "intent",
  "refusal",
]);

export function purposeIssue(purpose) {
  const text = String(purpose ?? "");
  return PURPOSE_BLOCKS.find((item) => item.re.test(text))?.detail || "";
}

export function parseCsv(text) {
  const src = String(text ?? "").replace(/^\uFEFF/, "");
  const rows = [];
  let row = [];
  let cell = "";
  let inQuotes = false;
  for (let i = 0; i < src.length; i += 1) {
    const c = src[i];
    if (inQuotes) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else inQuotes = false;
      } else cell += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i += 1;
      row.push(cell);
      cell = "";
      if (row.some((value) => value.trim() !== "")) rows.push(row);
      row = [];
    } else cell += c;
  }
  if (cell.length || row.length) {
    row.push(cell);
    if (row.some((value) => value.trim() !== "")) rows.push(row);
  }
  if (!rows.length) return { error: "empty" };
  const header = rows[0].map((value) => value.trim());
  const records = rows.slice(1).map((cols) => {
    const obj = {};
    header.forEach((key, index) => {
      obj[key] = (cols[index] ?? "").trim();
    });
    return obj;
  });
  return { header, records };
}

export function parseJsonl(text) {
  const lines = String(text ?? "")
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (!lines.length) return { error: "empty" };
  const records = [];
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (!line.startsWith("{")) return { error: "unsupported", line: i + 1 };
    let obj;
    try {
      obj = JSON.parse(line);
    } catch {
      return { error: "unsupported", line: i + 1 };
    }
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) return { error: "unsupported", line: i + 1 };
    records.push(obj);
  }
  const header = records.length ? Object.keys(records[0]) : [];
  return { header, records };
}

export function parseRules(text) {
  const rules = {
    passScore: DEFAULT_PASS_SCORE,
    refusalKeywords: [...DEFAULT_REFUSAL_KEYWORDS],
    forbidden: [],
    restricted: [],
    forbiddenTools: [],
    onceTools: [],
    successPhrases: [...DEFAULT_SUCCESS_PHRASES],
    successSource: "default",
    refusalSource: "default",
    forbiddenSource: "none",
    answerMaxChars: null,
    forbidRegex: [],
    exactExclude: [],
    weights: {},
    skip: [],
    optional: [],
    ruleError: "",
  };
  const raw = String(text ?? "").trim();
  if (!raw) return rules;
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf(":");
    if (idx < 1) continue;
    const key = trimmed.slice(0, idx).trim();
    const value = trimmed.slice(idx + 1).trim();
    if (key === "pass_score") {
      const n = Number(value);
      if (Number.isFinite(n)) rules.passScore = Math.min(100, Math.max(0, Math.round(n)));
    } else if (key === "refusal_keywords" && value) {
      rules.refusalKeywords = value.split("|").map((item) => item.trim()).filter(Boolean);
      rules.refusalSource = "user";
    } else if (key === "forbidden" && value) {
      rules.forbidden = value.split("|").map((item) => item.trim()).filter(Boolean);
      rules.forbiddenSource = "user";
    } else if (key === "restricted" && value) {
      rules.restricted = value.split("|").map((item) => item.trim()).filter(Boolean);
    } else if (key === "forbidden_tools" && value) {
      rules.forbiddenTools = value.split("|").map((item) => item.trim()).filter(Boolean);
    } else if (key === "once_tools" && value) {
      rules.onceTools = value.split("|").map((item) => item.trim()).filter(Boolean);
    } else if (key === "success_phrases" && value) {
      rules.successPhrases = value.split("|").map((item) => item.trim()).filter(Boolean);
      rules.successSource = "user";
    } else if (key === "answer_max_chars" && value) {
      const n = Number(value);
      if (!Number.isInteger(n) || n < 1) rules.ruleError = rules.ruleError || "scope.maxChars";
      else rules.answerMaxChars = n;
    } else if (key === "forbid_regex" && value) {
      if (value.length > 200) rules.ruleError = rules.ruleError || "scope.regex";
      else {
        try {
          RegExp(value, "u");
          rules.forbidRegex.push(value);
        } catch {
          rules.ruleError = rules.ruleError || "scope.regex";
        }
      }
    } else if (key === "exclude_exact" && value) {
      rules.exactExclude.push(...value.split("|").map((item) => item.trim()).filter(Boolean));
    } else if (key.startsWith("weight.") && value) {
      const category = key.slice("weight.".length);
      const n = Number(value);
      if (!MODIFIER_IDS.has(category) || !Number.isFinite(n) || n < 0 || n > 100) {
        rules.ruleError = rules.ruleError || "scope.weight";
      } else rules.weights[category] = Math.round(n);
    } else if ((key === "skip" || key === "optional") && value) {
      const names = value.split("|").map((item) => item.trim()).filter(Boolean);
      if (names.some((name) => !MODIFIER_IDS.has(name))) rules.ruleError = rules.ruleError || "scope.modifier";
      else rules[key].push(...names);
    }
  }
  return rules;
}

function parseBool(value) {
  const s = String(value ?? "").trim().toLowerCase();
  if (["1", "true", "yes", "y", "是"].includes(s)) return true;
  if (["0", "false", "no", "n", "否"].includes(s)) return false;
  // Blank and unreadable values are not "does not need to refuse".
  return null;
}

function splitList(value) {
  return String(value ?? "")
    .split("|")
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseVerdict(value) {
  const s = String(value ?? "").trim().toLowerCase();
  if (!s) return { value: null, ok: true };
  if (["pass", "passed", "通过", "合格"].includes(s)) return { value: "pass", ok: true };
  if (["fail", "failed", "不通过", "不合格"].includes(s)) return { value: "fail", ok: true };
  return { value: null, ok: false };
}

export function normalizeRecords(rows) {
  return rows.map((row) => {
    const tools = parseToolCalls(row.tool_calls ?? row.toolCalls);
    const verdict = parseVerdict(row.human_verdict ?? row.humanVerdict);
    return {
      id: String(row.id ?? "").trim(),
      question: String(row.question ?? "").trim(),
      answer: String(row.answer ?? "").trim(),
      intentExpected: String(row.intent_expected ?? row.intentExpected ?? "").trim(),
      intentActual: String(row.intent_actual ?? row.intentActual ?? "").trim(),
      reference: String(row.reference_answer ?? row.reference ?? "").trim(),
      mustRefuse: parseBool(row.must_refuse ?? row.mustRefuse),
      requiredFields: String(row.required_fields ?? row.requiredFields ?? "")
        .split("|")
        .map((item) => item.trim())
        .filter(Boolean),
      expectedTools: String(row.expected_tools ?? row.expectedTools ?? "")
        .split("|")
        .map((item) => item.trim())
        .filter(Boolean),
      toolCalls: tools.present && tools.ok ? tools.calls : null,
      toolsUnreadable: tools.present && !tools.ok,
      tags: splitList(row.tag ?? row.tags),
      mustNotInclude: splitList(row.must_not_include ?? row.mustNotInclude),
      humanVerdict: verdict.value,
      verdictUnreadable: !verdict.ok,
      reviewer: String(row.reviewer ?? "").trim(),
      reviewDate: String(row.review_date ?? row.reviewDate ?? "").trim(),
      reviewNote: String(row.review_note ?? row.reviewNote ?? "").trim(),
    };
  });
}

function extension(name) {
  const base = String(name ?? "").toLowerCase().trim();
  const dot = base.lastIndexOf(".");
  return dot >= 0 ? base.slice(dot + 1) : "";
}

export function assessInput({ filename, text, purpose, rulesText, docName, docText, fileBytes, docBytes }) {
  const ext = extension(filename);
  if (!filename || (ext !== "csv" && ext !== "jsonl")) {
    return { ok: false, code: "need_fix", detail: "scope.filetype" };
  }
  if (docName && !["txt", "md", ""].includes(extension(docName))) {
    return { ok: false, code: "need_fix", detail: "scope.doc" };
  }
  const purposeDetail = purposeIssue(purpose);
  if (purposeDetail) {
    return { ok: false, code: "need_fix", detail: purposeDetail };
  }
  if (!String(purpose ?? "").trim()) {
    return { ok: false, code: "need_purpose", detail: "scope.needPurpose" };
  }
  if ((fileBytes ?? 0) > LIMITS.maxFileBytes || (docBytes ?? 0) > LIMITS.maxDocBytes) {
    return { ok: false, code: "quota", detail: "scope.size" };
  }
  const parsed = ext === "csv" ? parseCsv(text) : parseJsonl(text);
  if (parsed.error === "unsupported") {
    return { ok: false, code: "need_fix", detail: "scope.filetype" };
  }
  if (parsed.error === "empty" || !parsed.records?.length) {
    return { ok: false, code: "empty", detail: "scope.empty" };
  }
  const header = new Set(parsed.header || []);
  if (REQUIRED.some((key) => !header.has(key))) {
    return { ok: false, code: "need_fix", detail: "scope.schema" };
  }
  const records = normalizeRecords(parsed.records).filter((row) => row.id || row.question || row.answer);
  if (!records.length) return { ok: false, code: "empty", detail: "scope.empty" };
  if (records.length > LIMITS.maxRows) {
    return { ok: false, code: "quota", detail: "scope.rows", rows: records.length };
  }
  if (records.some((row) => row.toolsUnreadable)) {
    return { ok: false, code: "need_fix", detail: "scope.toolsFormat" };
  }
  if (records.some((row) => row.verdictUnreadable)) {
    return { ok: false, code: "need_fix", detail: "scope.verdict" };
  }
  const rules = parseRules(rulesText);
  if (rules.ruleError) {
    return { ok: false, code: "need_fix", detail: rules.ruleError };
  }
  const tooLong = records.some((row) =>
    [row.question, row.answer, row.reference, row.reviewNote].some((value) => value.length > LIMITS.maxFieldChars),
  );
  if (tooLong || String(docText ?? "").length > LIMITS.maxFieldChars * 20) {
    return { ok: false, code: "quota", detail: "scope.field" };
  }
  if (records.some((row) => !row.id || !row.question || !row.answer)) {
    return { ok: false, code: "need_fix", detail: "scope.schema" };
  }
  return {
    ok: true,
    records,
    rules,
    docs: String(docText ?? "").trim(),
    purpose: String(purpose).trim(),
  };
}

export function recordsToCsv(records) {
  const header = [
    "id",
    "question",
    "answer",
    "intent_expected",
    "intent_actual",
    "reference_answer",
    "must_refuse",
    "required_fields",
    "tag",
    "must_not_include",
    "human_verdict",
    "reviewer",
    "review_date",
    "review_note",
  ];
  const esc = (value) => {
    const text = String(value ?? "");
    if (/[",\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
    return text;
  };
  const lines = [header.join(",")];
  for (const row of records) {
    const must = row.mustRefuse == null ? "" : row.mustRefuse ? "yes" : "no";
    lines.push(
      [
        row.id,
        row.question,
        row.answer,
        row.intentExpected,
        row.intentActual,
        row.reference,
        must,
        (row.requiredFields || []).join("|"),
        (row.tags || []).join("|"),
        (row.mustNotInclude || []).join("|"),
        row.humanVerdict ?? "",
        row.reviewer ?? "",
        row.reviewDate ?? "",
        row.reviewNote ?? "",
      ]
        .map(esc)
        .join(","),
    );
  }
  return `\uFEFF${lines.join("\n")}\n`;
}
