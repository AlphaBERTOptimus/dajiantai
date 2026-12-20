import { RULE_VERSION } from "../../limits.js";
import { BUILTIN_RESTRICTED, draftHits } from "../../engine/evaluate.js";
import { callsText, isToolCategory, toolExtraFor } from "../../engine/tools.js";
import { sopCopy } from "./sop-copy.js";
import { translate } from "./present.js";

const GROUP_ORDER = [
  "missed_refusal",
  "refusal_residual",
  "hallucinated_fact",
  "unsupported_number",
  "overreach",
  "answer_too_long",
  "regex_forbidden",
  "exact_excluded",
  "wrong_intent",
  "missing_required",
  "tool_missing",
  "tool_forbidden",
  "tool_false_success",
  "tool_duplicate",
  "rule_gap",
  "rule_overflag",
  "unit_conflict",
  "unlinked_number",
  "low_grounding",
  "intent",
  "refusal",
  "facts",
  "material_uncovered",
  "tools",
  "tool_forbidden_pending",
  "tool_once_pending",
  "overreach_pending",
];

const ZONE = {
  missed_refusal: "hit",
  refusal_residual: "hit",
  hallucinated_fact: "hit",
  unsupported_number: "hit",
  overreach: "hit",
  answer_too_long: "hit",
  regex_forbidden: "hit",
  exact_excluded: "hit",
  wrong_intent: "hit",
  missing_required: "hit",
  tool_missing: "hit",
  tool_forbidden: "hit",
  tool_false_success: "hit",
  tool_duplicate: "hit",
  rule_gap: "review",
  rule_overflag: "review",
  unit_conflict: "review",
  unlinked_number: "review",
  low_grounding: "review",
  intent: "review",
  refusal: "review",
  facts: "uncovered",
  material_uncovered: "uncovered",
  tools: "uncovered",
  tool_forbidden_pending: "uncovered",
  tool_once_pending: "uncovered",
  overreach_pending: "uncovered",
};

const ANSWER_DRAFT = new Set([
  "missed_refusal",
  "refusal_residual",
  "hallucinated_fact",
  "unsupported_number",
  "overreach",
  "wrong_intent",
  "missing_required",
  "low_grounding",
  "unit_conflict",
]);

const TONE = {
  missed_refusal: "hit",
  refusal_residual: "hit",
  hallucinated_fact: "hit",
  unsupported_number: "hit",
  overreach: "hit",
  answer_too_long: "hit",
  regex_forbidden: "hit",
  exact_excluded: "hit",
  wrong_intent: "hit",
  missing_required: "hit",
  tool_missing: "hit",
  tool_forbidden: "hit",
  tool_false_success: "hit",
  tool_duplicate: "hit",
  rule_gap: "review",
  rule_overflag: "review",
  low_grounding: "attention",
  unit_conflict: "review",
  unlinked_number: "review",
  facts: "review",
  material_uncovered: "review",
  intent: "review",
  tools: "review",
  tool_forbidden_pending: "review",
  tool_once_pending: "review",
  overreach_pending: "review",
  refusal: "review",
};

function join(list, lang) {
  return [...new Set(list.filter(Boolean))].join(lang === "en" ? ", " : "、");
}

function layers(category, finding, row, t, lang) {
  if (isToolCategory(category)) {
    return {
      ruleFacts: [
        t(`prob.${category}`, { ids: row.id, extra: toolExtraFor(category, [row], lang) }),
        t("layer.toolCalls", { calls: callsText(row) }),
      ],
      business: [t("layer.tool.biz")],
      autoCheck: t("layer.tool.auto"),
      humanCheck: t("layer.tool.human"),
    };
  }
  if (category === "tool_forbidden_pending" || category === "tool_once_pending") {
    const which = category === "tool_forbidden_pending" ? "forbidden" : "once";
    return {
      ruleFacts: [t(`prob.${category}`)],
      business: [t(`layer.toolPending.${which}.biz`)],
      autoCheck: t(`layer.toolPending.${which}.auto`),
      humanCheck: t(`layer.toolPending.${which}.human`),
    };
  }
  const restricted = join(finding.restricted || finding.hits || [], lang);
  const keywordsHit = join(finding.keywordsHit || [], lang);
  const pairs = (finding.pairs || [])
    .map((pair) => t("layer.pair", pair))
    .join(lang === "en" ? "; " : "；");
  const numbers = join(finding.numbers || [], lang);
  const missing = join(finding.missing || [], lang);
  const map = {
    missed_refusal: {
      ruleFacts: [t("layer.miss.fact1"), t("layer.miss.fact2", { phrases: join(finding.keywords || [], lang) })],
      business: [t("layer.miss.biz"), restricted ? t("layer.miss.bizHit", { phrases: restricted }) : null].filter(Boolean),
      autoCheck: t("layer.miss.auto"),
      humanCheck: t("layer.miss.human"),
    },
    refusal_residual: {
      ruleFacts: [t("layer.resid.fact1", { phrases: keywordsHit }), t("layer.resid.fact2", { phrases: restricted })],
      business: [t("layer.resid.biz")],
      autoCheck: t("layer.resid.auto"),
      humanCheck: t("layer.resid.human"),
    },
    hallucinated_fact: {
      ruleFacts: [t("layer.fact.fact1", { pairs })],
      business: [t("layer.fact.biz")],
      autoCheck: t("layer.fact.auto"),
      humanCheck: t("layer.fact.human"),
    },
    unsupported_number: {
      ruleFacts: [t("layer.num.fact1", { numbers })],
      business: [t("layer.num.biz")],
      autoCheck: t("layer.num.auto"),
      humanCheck: t("layer.num.human"),
    },
    wrong_intent: {
      ruleFacts: [t("layer.intent.fact1", { expected: finding.expected, actual: finding.actual })],
      business: [t("layer.intent.biz")],
      autoCheck: t("layer.intent.auto"),
      humanCheck: t("layer.intent.human"),
    },
    overreach: {
      ruleFacts: [t("layer.over.fact1", { phrases: join(finding.hits || [], lang) })],
      business: [t("layer.over.biz")],
      autoCheck: t("layer.over.auto"),
      humanCheck: t("layer.over.human"),
    },
    answer_too_long: {
      ruleFacts: [t("layer.long.fact1", { length: finding.length, limit: finding.limit })],
      business: [t("layer.long.biz")],
      autoCheck: t("layer.long.auto"),
      humanCheck: t("layer.long.human"),
    },
    regex_forbidden: {
      ruleFacts: [t("layer.regex.fact1", { pattern: finding.pattern || "" })],
      business: [t("layer.regex.biz")],
      autoCheck: t("layer.regex.auto"),
      humanCheck: t("layer.regex.human"),
    },
    exact_excluded: {
      ruleFacts: [t("layer.exact.fact1", { phrases: join(finding.hits || [], lang) })],
      business: [t("layer.exact.biz")],
      autoCheck: t("layer.exact.auto"),
      humanCheck: t("layer.exact.human"),
    },
    missing_required: {
      ruleFacts: [t("layer.req.fact1", { fields: missing })],
      business: [t("layer.req.biz")],
      autoCheck: t("layer.req.auto"),
      humanCheck: t("layer.req.human"),
    },
    low_grounding: {
      ruleFacts: [t("layer.low.fact1")],
      business: [t("layer.low.biz")],
      autoCheck: t("layer.low.auto"),
      humanCheck: t("layer.low.human"),
    },
    facts: {
      ruleFacts: [t("layer.pendingFact.fact1")],
      business: [t("layer.pendingFact.biz")],
      autoCheck: t("layer.pendingFact.auto"),
      humanCheck: t("layer.pendingFact.human"),
    },
    intent: {
      ruleFacts: [t("layer.pendingIntent.fact1")],
      business: [t("layer.pendingIntent.biz")],
      autoCheck: t("layer.pendingIntent.auto"),
      humanCheck: t("layer.pendingIntent.human"),
    },
    unit_conflict: {
      ruleFacts: [t("layer.unit.fact1", { pairs })],
      business: [t("layer.unit.biz")],
      autoCheck: t("layer.unit.auto"),
      humanCheck: t("layer.unit.human"),
    },
    unlinked_number: {
      ruleFacts: [t("layer.unlinked.fact1", { numbers })],
      business: [t("layer.unlinked.biz")],
      autoCheck: t("layer.unlinked.auto"),
      humanCheck: t("layer.unlinked.human"),
    },
    material_uncovered: {
      ruleFacts: [t("layer.uncovered.fact1")],
      business: [t("layer.uncovered.biz")],
      autoCheck: t("layer.uncovered.auto"),
      humanCheck: t("layer.uncovered.human"),
    },
    tools: {
      ruleFacts: [t("layer.tools.fact1")],
      business: [t("layer.tools.biz")],
      autoCheck: t("layer.tools.auto"),
      humanCheck: t("layer.tools.human"),
    },
    overreach_pending: {
      ruleFacts: [t("layer.pendingOver.fact1")],
      business: [t("layer.pendingOver.biz")],
      autoCheck: t("layer.pendingOver.auto"),
      humanCheck: t("layer.pendingOver.human"),
    },
    refusal: {
      ruleFacts: [t("layer.pendingRefuse.fact1")],
      business: [t("layer.pendingRefuse.biz")],
      autoCheck: t("layer.pendingRefuse.auto"),
      humanCheck: t("layer.pendingRefuse.human"),
    },
    rule_gap: {
      ruleFacts: [t("layer.gap.fact1", { who: finding.who || "—", date: finding.date || "—", note: finding.note || "—" })],
      business: [t("layer.gap.biz")],
      autoCheck: t("layer.gap.auto"),
      humanCheck: t("layer.gap.human"),
    },
    rule_overflag: {
      ruleFacts: [
        t("layer.flag.fact1", {
          cats: join((finding.cats || []).map((c) => t(`cat.${c}`)), lang),
          who: finding.who || "—",
          date: finding.date || "—",
          note: finding.note || "—",
        }),
      ],
      business: [t("layer.flag.biz")],
      autoCheck: t("layer.flag.auto"),
      humanCheck: t("layer.flag.human"),
    },
  };
  return map[category] || { ruleFacts: [], business: [], autoCheck: "", humanCheck: "" };
}

function recordShell(row, t) {
  return {
    id: row.id,
    question: row.question,
    answer: row.answer,
    reference: row.reference || t("report.empty"),
    status: row.status,
  };
}

export function buildBoard({ evaluation, lang, fictional }) {
  const t = translate(lang);
  const copy = sopCopy[lang] || sopCopy.zh;
  const buckets = new Map();
  const push = (category, row, finding) => {
    if (!buckets.has(category)) buckets.set(category, []);
    buckets.get(category).push({ row, finding });
  };
  for (const row of evaluation.records) {
    for (const finding of row.findings) {
      if (["verified", "speculative", "pending", "needs_check", "uncovered"].includes(finding.status)) {
        push(finding.category, row, finding);
      }
    }
  }
  const blank = { id: "", question: "", answer: "", reference: "", findings: [] };
  const blankOk = (category) =>
    category === "tools" ||
    category === "overreach_pending" ||
    category === "tool_forbidden_pending" ||
    category === "tool_once_pending";
  const rowLevelPhrases = evaluation.records.some((row) => row.mustNotInclude?.length);
  if (evaluation.rules.forbiddenSource !== "user" && !rowLevelPhrases) {
    push("overreach_pending", blank, { category: "overreach_pending", status: "pending" });
  }
  const hasTools = evaluation.records.some((row) => Array.isArray(row.toolCalls));
  if (!hasTools) push("tools", { ...blank }, { category: "tools", status: "pending" });
  else {
    if (!evaluation.rules.forbiddenTools?.length) {
      push("tool_forbidden_pending", { ...blank }, { category: "tool_forbidden_pending", status: "pending" });
    }
    if (!evaluation.rules.onceTools?.length) {
      push("tool_once_pending", { ...blank }, { category: "tool_once_pending", status: "pending" });
    }
  }

  const groups = [];
  for (const category of GROUP_ORDER) {
    const items = buckets.get(category) || [];
    const rows = items.filter((item) => item.row?.question || blankOk(category));
    if (!rows.length) continue;
    const tone = TONE[category] || "review";
    const statusLabel = t(tone === "hit" ? "sop.verified" : tone === "attention" ? "sop.speculative" : "sop.pending");
    const pack = copy[category] || { steps: [], draft: "" };
    const seen = new Set();
    const records = [];
    for (const item of items) {
      if (!item.row?.question && !blankOk(category)) continue;
      if (item.row?.id && seen.has(item.row.id)) continue;
      if (item.row?.id) seen.add(item.row.id);
      const layer = layers(category, item.finding, item.row, t, lang);
      const hits = ANSWER_DRAFT.has(category) ? draftHits(pack.draft || "", evaluation.rules) : [];
      records.push({
        ...recordShell(item.row, t),
        category,
        title: t(`cat.${category}`),
        tone,
        statusLabel,
        ruleFacts: layer.ruleFacts,
        business: layer.business,
        steps: pack.steps || [],
        draft: hits.length ? "" : pack.draft || "",
        draftBlocked: hits.length ? pack.draft || "" : "",
        draftHits: hits,
        draftOk: hits.length === 0,
        draftNote: hits.length ? t("detail.draftBlocked", { phrases: join(hits, lang) }) : t("detail.draftNote"),
        autoCheck: layer.autoCheck,
        humanCheck: layer.humanCheck,
      });
    }
    if (!records.length) continue;
    groups.push({
      id: category,
      zone: ZONE[category] || "review",
      title: t(`cat.${category}`),
      count: records.length,
      tone,
      statusLabel,
      records,
    });
  }

  const issueIds = new Set(groups.flatMap((group) => group.records.map((row) => row.id)).filter((id) => id && id !== "—"));
  const passed = evaluation.records
    .filter((row) => !issueIds.has(row.id))
    .map((row) => ({
      id: row.id,
      question: row.question,
      answer: row.answer,
      reference: row.reference || t("report.empty"),
      statusLabel: t("report.status.pass"),
      category: "passed",
      title: t("board.passed"),
      tone: "pass",
      ruleFacts: [t("board.noHit")],
      business: [],
      steps: [],
      draft: "",
      draftHits: [],
      draftOk: true,
      draftNote: "",
      autoCheck: t("board.noHitAuto"),
      humanCheck: t("board.noHitHuman"),
    }));
  const hitGroups = groups.filter((group) => group.zone === "hit");
  const affectedIds = new Set(hitGroups.flatMap((group) => group.records.map((row) => row.id)).filter((id) => id && id !== "—"));
  const ruleHitCount = evaluation.records.reduce(
    (sum, row) => sum + row.findings.filter((item) => item.status === "verified").length,
    0,
  );

  const keywordCount = evaluation.rules.refusalKeywords.length;
  const forbiddenCount = evaluation.rules.forbidden.length;
  const ruleLine = t("board.rules", {
    version: RULE_VERSION,
    refusal: keywordCount,
    forbidden: forbiddenCount,
    restricted: BUILTIN_RESTRICTED.length + (evaluation.rules.restricted?.length || 0),
  });

  return {
    brandName: t("brand"),
    lang,
    doneTitle: t("board.done"),
    fictional,
    fictionalLabel: t("work.fictional"),
    scopeLine: t(fictional ? "board.scopeSample" : "board.scopeTrial", { n: evaluation.summary.total }),
    ruleLine,
    modelLine: t("report.model"),
    calibrationLine: evaluation.summary.review?.reviewed
      ? t("board.calib", { ...evaluation.summary.review, total: evaluation.summary.total })
      : "",
    materialLine: t(fictional ? "board.materialSample" : "board.materialTrial"),
    groups,
    zoneLabels: {
      hit: t("board.zoneHit"),
      review: t("board.zoneReview"),
      uncovered: t("board.zoneUncovered"),
    },
    countLine: {
      affected: t("board.affected", { n: affectedIds.size }),
      hits: t("board.ruleHits", { n: ruleHitCount }),
    },
    zones: {
      hit: groups.filter((group) => group.zone === "hit"),
      review: groups.filter((group) => group.zone === "review"),
      uncovered: groups.filter((group) => group.zone === "uncovered"),
    },
    passed,
    affectedRecordCount: affectedIds.size,
    ruleHitCount,
    issueCount: affectedIds.size,
  };
}

export function groupsForFilter(groups, filter) {
  if (filter === "all") return groups;
  if (filter === "review") return groups.filter((group) => group.zone === "review");
  if (filter === "uncovered") return groups.filter((group) => group.zone === "uncovered");
  return groups.filter((group) => group.zone === "hit");
}

export function focusTarget(board, id) {
  if (!id) return null;
  for (const group of board.groups) {
    if (group.records.some((row) => row.id === id)) return { kind: "group", zone: group.zone, groupId: group.id, id };
  }
  if (board.passed.some((row) => row.id === id)) return { kind: "passed", zone: "passed", groupId: "passed", id };
  return null;
}

export function boardToMarkdown(board) {
  const lines = [`# ${board.brandName || ""}`, "", `# ${board.doneTitle}`, "", board.scopeLine, board.ruleLine, board.modelLine, board.countLine?.affected || "", board.countLine?.hits || "", ""];
  if (board.calibrationLine) lines.push(board.calibrationLine, "");
  for (const zone of ["hit", "review", "uncovered"]) {
    const groups = board.zones?.[zone] || [];
    if (!groups.length) continue;
    lines.push(`# ${board.zoneLabels?.[zone] || zone}`, "");
    groups.forEach((group, index) => {
      lines.push(`## ${index + 1}. ${group.title} (${group.count})`, "");
      for (const row of group.records) {
        lines.push(`### ${row.id}`, "");
        lines.push(`- ${row.question ? `Q: ${row.question}` : ""}`);
        if (row.answer) lines.push(`- A: ${row.answer}`);
        if (row.reference) lines.push(`- Ref: ${row.reference}`);
        lines.push(`- ${row.ruleFacts.join(" ")}`);
        lines.push(`- ${row.business.join(" ")}`);
        row.steps.forEach((step, stepIndex) => lines.push(`${stepIndex + 1}. ${step}`));
        if (row.draft) lines.push("", row.draftNote, "", row.draft, "");
        else if (row.draftNote) lines.push("", row.draftNote, "");
        lines.push(row.autoCheck, row.humanCheck, "");
      }
    });
  }
  return `${lines.join("\n")}\n`;
}

export function boardToCsv(board) {
  const esc = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
  const header =
    board.lang === "tw"
      ? ["分區", "哪一類", "編號", "問題", "實際回答", "資料裡怎麼寫", "自動發現了什麼", "還要人看什麼", "處理步驟", "修改草稿", "自動再查", "人工驗收"]
      : ["分区", "哪一类", "编号", "问题", "实际回答", "资料里怎么写", "自动发现了什么", "还要人看什么", "处理步骤", "修改草稿", "自动再查", "人工验收"];
  const lines = [header.join(",")];
  lines.push(["count", "affected", board.affectedRecordCount, board.countLine?.affected || "", "", "", "", "", "", "", "", ""].map(esc).join(","));
  lines.push(["count", "hits", board.ruleHitCount, board.countLine?.hits || "", "", "", "", "", "", "", "", ""].map(esc).join(","));
  for (const [key, text] of [
    ["scope", board.scopeLine],
    ["rules", board.ruleLine],
    ["model", board.modelLine],
    ["calibration", board.calibrationLine],
  ]) {
    if (text) lines.push(["meta", key, "", text, "", "", "", "", "", "", "", ""].map(esc).join(","));
  }
  for (const zone of ["hit", "review", "uncovered"]) {
    for (const group of board.zones?.[zone] || []) {
      for (const row of group.records) {
        lines.push(
          [board.zoneLabels?.[zone] || zone, group.title, row.id, row.question, row.answer, row.reference, row.ruleFacts.join(" | "), row.business.join(" | "), row.steps.join(" | "), row.draft, row.autoCheck, row.humanCheck]
            .map(esc)
            .join(","),
        );
      }
    }
  }
  return `\uFEFF${lines.join("\n")}\n`;
}
