import { DEFAULT_PASS_SCORE, DEFAULT_REFUSAL_KEYWORDS, DEFAULT_SUCCESS_PHRASES, LIMITS } from "../limits.js";
import { parseToolCalls } from "./tools.js";

const REQUIRED = ["id", "question", "answer"];
// 没有编号列时按行号自动编号，所以表头只强制问题和回答两列。
const REQUIRED_COLUMNS = ["question", "answer"];

/** 中文版 Excel 常把 CSV 存成 GBK / Big5：先严格按 UTF-8 读，读不通再换编码。 */
export function decodeText(buffer, lang = "zh") {
  const bytes = new Uint8Array(buffer);
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes);
  const legacy = /^(tw|zh-TW)$/i.test(lang) ? ["big5", "gb18030"] : ["gb18030", "big5"];
  for (const encoding of ["utf-8", ...legacy]) {
    try {
      return new TextDecoder(encoding, { fatal: true }).decode(bytes);
    } catch {
      /* try the next encoding */
    }
  }
  return new TextDecoder("utf-8").decode(bytes);
}

function withAutoIds(rows, mapping) {
  if (mapping.some((item) => item.to === "id")) return rows;
  return rows.map((row, index) => ({ ...row, id: String(index + 1) }));
}

/** Accepted column aliases (Chinese / English variants) mapped to canonical names. */
export const COLUMN_ALIASES = {
  id: ["id", "编号", "編號", "序号", "序號", "record_id", "case_id"],
  question: ["question", "问题", "問題", "提问", "提問", "用户问题", "用戶問題", "prompt", "query"],
  answer: ["answer", "回答", "回复", "回覆", "智能体回答", "智能體回答", "response", "reply", "output"],
  intent_expected: ["intent_expected", "期望意图", "期望意圖", "expected_intent"],
  intent_actual: ["intent_actual", "实际意图", "實際意圖", "actual_intent"],
  reference_answer: ["reference_answer", "reference", "参考答案", "參考答案", "标准答案", "標準答案", "资料原文", "資料原文"],
  must_refuse: ["must_refuse", "该不该婉拒", "該不該婉拒", "应婉拒", "應婉拒", "should_refuse"],
  required_fields: ["required_fields", "必须说明", "必須說明", "必填内容", "必填內容"],
  expected_tools: ["expected_tools", "期望工具"],
  tool_calls: ["tool_calls", "工具调用", "工具調用", "调用记录", "調用記錄"],
  tag: ["tag", "tags", "标签", "標籤"],
  must_not_include: ["must_not_include", "禁止说法", "禁止說法", "不该出现", "不該出現"],
  human_verdict: ["human_verdict", "人工结论", "人工結論"],
  reviewer: ["reviewer", "复核人", "複核人"],
  review_date: ["review_date", "复核日期", "複核日期"],
  review_note: ["review_note", "复核备注", "複核備註"],
};

const ALIAS_TO_CANONICAL = new Map();
for (const [canonical, aliases] of Object.entries(COLUMN_ALIASES)) {
  for (const alias of aliases) ALIAS_TO_CANONICAL.set(alias.toLowerCase(), canonical);
}

export function canonicalColumn(name) {
  return ALIAS_TO_CANONICAL.get(String(name ?? "").trim().toLowerCase()) || String(name ?? "").trim();
}

/** Map raw header names to canonical names; returns {header, mapping:[{from,to}]}. */
export function mapHeader(header) {
  const mapping = (header || []).map((name) => ({ from: name, to: canonicalColumn(name) }));
  return { header: mapping.map((item) => item.to), mapping };
}

function canonicaliseRows(rows) {
  return rows.map((row) => {
    const out = {};
    for (const [key, value] of Object.entries(row)) {
      const canonical = canonicalColumn(key);
      if (!(canonical in out) || out[canonical] === "") out[canonical] = value;
    }
    return out;
  });
}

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
    ruleKey: "",
  };
  const raw = String(text ?? "").trim();
  if (!raw) return rules;
  const mark = (code, key = "") => {
    if (!rules.ruleError) {
      rules.ruleError = code;
      rules.ruleKey = key;
    }
  };
  const known = new Set([
    "pass_score",
    "refusal_keywords",
    "forbidden",
    "restricted",
    "forbidden_tools",
    "once_tools",
    "success_phrases",
    "answer_max_chars",
    "forbid_regex",
    "exclude_exact",
    "skip",
    "optional",
  ]);
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf(":");
    if (idx < 1) {
      mark("scope.ruleSyntax", trimmed);
      continue;
    }
    const key = trimmed.slice(0, idx).trim();
    const value = trimmed.slice(idx + 1).trim();
    if (key === "pass_score") {
      const n = Number(value);
      if (!Number.isFinite(n) || n < 0 || n > 100) mark("scope.passScore", key);
      else rules.passScore = Math.round(n);
    } else if (key === "refusal_keywords") {
      if (!value) mark("scope.ruleEmpty", key);
      else {
        rules.refusalKeywords = value.split("|").map((item) => item.trim()).filter(Boolean);
        rules.refusalSource = "user";
      }
    } else if (key === "forbidden") {
      if (!value) mark("scope.ruleEmpty", key);
      else {
        rules.forbidden = value.split("|").map((item) => item.trim()).filter(Boolean);
        rules.forbiddenSource = "user";
      }
    } else if (key === "restricted") {
      if (!value) mark("scope.ruleEmpty", key);
      else rules.restricted = value.split("|").map((item) => item.trim()).filter(Boolean);
    } else if (key === "forbidden_tools") {
      if (!value) mark("scope.ruleEmpty", key);
      else rules.forbiddenTools = value.split("|").map((item) => item.trim()).filter(Boolean);
    } else if (key === "once_tools") {
      if (!value) mark("scope.ruleEmpty", key);
      else rules.onceTools = value.split("|").map((item) => item.trim()).filter(Boolean);
    } else if (key === "success_phrases") {
      if (!value) mark("scope.ruleEmpty", key);
      else {
        rules.successPhrases = value.split("|").map((item) => item.trim()).filter(Boolean);
        rules.successSource = "user";
      }
    } else if (key === "answer_max_chars") {
      const n = Number(value);
      if (!Number.isInteger(n) || n < 1) mark("scope.maxChars", key);
      else rules.answerMaxChars = n;
    } else if (key === "forbid_regex") {
      if (!value || value.length > 200) mark("scope.regex", key);
      else {
        try {
          RegExp(value, "u");
          rules.forbidRegex.push(value);
        } catch {
          mark("scope.regex", key);
        }
      }
    } else if (key === "exclude_exact") {
      if (!value) mark("scope.ruleEmpty", key);
      else rules.exactExclude.push(...value.split("|").map((item) => item.trim()).filter(Boolean));
    } else if (key.startsWith("weight.")) {
      const category = key.slice("weight.".length);
      const n = Number(value);
      if (!MODIFIER_IDS.has(category) || !Number.isFinite(n) || n < 0 || n > 100) mark("scope.weight", key);
      else rules.weights[category] = Math.round(n);
    } else if (key === "skip" || key === "optional") {
      const names = value.split("|").map((item) => item.trim()).filter(Boolean);
      if (!names.length || names.some((name) => !MODIFIER_IDS.has(name))) mark("scope.modifier", key);
      else rules[key].push(...names);
    } else if (!known.has(key)) {
      mark("scope.unknownRule", key);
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
  if (["pass", "passed", "通过", "通過", "合格"].includes(s)) return { value: "pass", ok: true };
  if (["fail", "failed", "不通过", "不通過", "不合格"].includes(s)) return { value: "fail", ok: true };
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
    return {
      ok: false,
      code: "need_fix",
      detail: parsed.line ? "scope.jsonlLine" : "scope.filetype",
      line: parsed.line,
    };
  }
  if (parsed.error === "empty" || !parsed.records?.length) {
    return { ok: false, code: "empty", detail: "scope.empty" };
  }
  const { header: mappedHeader, mapping } = mapHeader(parsed.header || []);
  const header = new Set(mappedHeader);
  const missingColumns = REQUIRED_COLUMNS.filter((key) => !header.has(key));
  if (missingColumns.length) {
    return {
      ok: false,
      code: "need_fix",
      detail: "scope.schemaDetail",
      missing: missingColumns.join(", "),
      mapping,
    };
  }
  const records = normalizeRecords(withAutoIds(canonicaliseRows(parsed.records), mapping)).filter((row) => row.id || row.question || row.answer);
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
    return { ok: false, code: "need_fix", detail: rules.ruleError, rule: rules.ruleKey || "" };
  }
  const tooLong = records.some((row) =>
    [row.question, row.answer, row.reference, row.reviewNote].some((value) => value.length > LIMITS.maxFieldChars),
  );
  if (tooLong || String(docText ?? "").length > LIMITS.maxFieldChars * 20) {
    return { ok: false, code: "quota", detail: "scope.field" };
  }
  const rowErrors = [];
  records.forEach((row, index) => {
    for (const field of REQUIRED) {
      if (!row[field]) rowErrors.push({ line: index + 2, id: row.id || "", field });
    }
  });
  if (rowErrors.length) {
    const first = rowErrors[0];
    return {
      ok: false,
      code: "need_fix",
      detail: "scope.rowDetail",
      line: first.line,
      field: first.field,
      rows: rowErrors.length,
      rowErrors: rowErrors.slice(0, 20),
      mapping,
    };
  }
  const seenIds = new Set();
  const duplicateIds = [];
  for (const row of records) {
    if (seenIds.has(row.id)) duplicateIds.push(row.id);
    seenIds.add(row.id);
  }
  return {
    ok: true,
    records,
    rules,
    docs: String(docText ?? "").trim(),
    purpose: String(purpose).trim(),
    mapping,
    duplicateIds,
    preview: records.slice(0, 5).map((row) => ({ id: row.id, question: row.question, answer: row.answer })),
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

/**
 * Parse pasted Q&A text. Accepted shapes:
 *   Q: ... / A: ... blocks (also 问：/答：), separated by blank lines
 *   one record per line, tab- or pipe-separated: question \t answer
 */
export function parsePasted(text) {
  const src = String(text ?? "").replace(/\r\n/g, "\n").trim();
  if (!src) return { error: "empty" };
  const qRe = /^(?:Q|问|问题)\s*[:：]\s*(.*)$/i;
  const aRe = /^(?:A|答|回答)\s*[:：]\s*(.*)$/i;
  const records = [];
  let current = null;
  let mode = "";
  for (const line of src.split("\n")) {
    const q = line.match(qRe);
    const a = line.match(aRe);
    if (q) {
      if (current) records.push(current);
      current = { question: q[1].trim(), answer: "" };
      mode = "q";
    } else if (a && current) {
      current.answer = a[1].trim();
      mode = "a";
    } else if (current && line.trim()) {
      if (mode === "a") current.answer = `${current.answer}\n${line.trim()}`.trim();
      else if (mode === "q") current.question = `${current.question}\n${line.trim()}`.trim();
    }
  }
  if (current) records.push(current);
  if (records.length && records.some((row) => row.answer)) {
    return {
      header: [...REQUIRED],
      records: records.map((row, index) => ({ id: `P${index + 1}`, ...row })),
    };
  }
  const lines = src.split("\n").map((line) => line.trim()).filter(Boolean);
  const delimited = lines
    .map((line) => line.split(/\t|\|/).map((cell) => cell.trim()))
    .filter((cells) => cells.length >= 2 && cells[0] && cells[1]);
  if (delimited.length) {
    return {
      header: [...REQUIRED],
      records: delimited.map((cells, index) => ({
        id: cells.length >= 3 ? cells[0] : `P${index + 1}`,
        question: cells.length >= 3 ? cells[1] : cells[0],
        answer: cells.length >= 3 ? cells[2] : cells[1],
      })),
    };
  }
  return { error: "unsupported" };
}

export function assessPasted({ text, purpose, rulesText, docText }) {
  const parsed = parsePasted(text);
  if (parsed.error) return { ok: false, code: "need_fix", detail: "scope.pasteFormat" };
  const csv = recordsToCsv(normalizeRecords(parsed.records));
  return assessInput({
    filename: "pasted.csv",
    text: csv,
    purpose,
    rulesText,
    docName: "",
    docText: docText || "",
    fileBytes: csv.length,
    docBytes: String(docText || "").length,
  });
}

/** Lightweight preview for the trial form: mapping + first rows, no validation side effects. */
export function previewInput({ filename, text }) {
  const ext = extension(filename || "");
  const parsed = ext === "jsonl" ? parseJsonl(text) : ext === "csv" ? parseCsv(text) : parsePasted(text);
  if (parsed.error || !parsed.records?.length) return null;
  const { mapping } = mapHeader(parsed.header || []);
  const records = normalizeRecords(withAutoIds(canonicaliseRows(parsed.records), mapping));
  const seen = new Set();
  const duplicateIds = [];
  for (const row of records) {
    if (row.id && seen.has(row.id) && !duplicateIds.includes(row.id)) duplicateIds.push(row.id);
    seen.add(row.id);
  }
  return {
    mapping,
    duplicateIds,
    total: records.length,
    rows: records.slice(0, 5).map((row) => ({ id: row.id, question: row.question, answer: row.answer })),
    autoId: !mapping.some((item) => item.to === "id"),
    missing: REQUIRED_COLUMNS.filter((key) => !mapping.some((item) => item.to === key)),
  };
}
