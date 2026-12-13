import { RULE_VERSION } from "../limits.js";

const esc = (value) => {
  const text = String(value ?? "");
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

const yesNo = (value) => (value == null ? "" : value ? "yes" : "no");

const MACHINE = { pass: "no_verified_issue", fail: "has_verified_issue", pending: "pending" };

function callsJson(row) {
  // A row with no tool_calls field is exported as a blank cell and read back as
  // "no calls recorded". That is a known small deviation.
  if (!Array.isArray(row.toolCalls)) return "";
  return JSON.stringify(
    row.toolCalls.map((call) => ({
      name: call.name,
      args: call.args,
      status: call.state === "failed" ? "error" : call.state === "ok" ? "ok" : "",
      ...(call.error ? { error: call.error } : {}),
    })),
  );
}

export function evaluationToReviewCsv(evaluation) {
  const withTools = evaluation.records.some((row) => Array.isArray(row.toolCalls));
  const header = [
    "id",
    "question",
    "answer",
    "intent_expected",
    "intent_actual",
    "reference_answer",
    "must_refuse",
    "required_fields",
    ...(withTools ? ["expected_tools", "tool_calls"] : []),
    "tag",
    "must_not_include",
    "rule_version",
    "machine_status",
    "machine_findings",
    "human_verdict",
    "reviewer",
    "review_date",
    "review_note",
  ];
  const lines = [header.join(",")];
  for (const row of evaluation.records) {
    const verified = row.findings.filter((item) => item.status === "verified").map((item) => item.category);
    const cells = [
      row.id,
      row.question,
      row.answer,
      row.intentExpected,
      row.intentActual,
      row.reference,
      yesNo(row.mustRefuse),
      (row.requiredFields || []).join("|"),
      ...(withTools ? [(row.expectedTools || []).join("|"), callsJson(row)] : []),
      (row.tags || []).join("|"),
      (row.mustNotInclude || []).join("|"),
      RULE_VERSION,
      MACHINE[row.status] || row.status,
      [...new Set(verified)].join("|"),
      row.humanVerdict || "",
      row.reviewer || "",
      row.reviewDate || "",
      row.reviewNote || "",
    ];
    lines.push(cells.map(esc).join(","));
  }
  return `\uFEFF${lines.join("\n")}\n`;
}
