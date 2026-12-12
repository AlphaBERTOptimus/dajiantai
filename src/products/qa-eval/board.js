import { RULE_VERSION } from "../../limits.js";
import { BUILTIN_RESTRICTED } from "../../engine/evaluate.js";
import { sopCopy } from "./sop-copy.js";
import { translate } from "./present.js";

const GROUP_ORDER = [
  "missed_refusal",
  "refusal_residual",
  "hallucinated_fact",
  "unsupported_number",
  "overreach",
  "wrong_intent",
  "missing_required",
  "low_grounding",
  "facts",
  "intent",
  "tools",
  "overreach_pending",
  "refusal",
];

const TONE = {
  missed_refusal: "hit",
  refusal_residual: "hit",
  hallucinated_fact: "hit",
  unsupported_number: "hit",
  overreach: "hit",
  wrong_intent: "hit",
  missing_required: "hit",
  low_grounding: "attention",
  facts: "review",
  intent: "review",
  tools: "review",
  overreach_pending: "review",
  refusal: "review",
};

function join(list, lang) {
  return [...new Set(list.filter(Boolean))].join(lang === "en" ? ", " : "、");
}

function layers(category, finding, row, t, lang) {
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
      if (finding.status === "verified" || finding.status === "speculative" || finding.status === "pending") {
        push(finding.category, row, finding);
      }
    }
  }
  const blank = { id: "", question: "", answer: "", reference: "", findings: [] };
  if (evaluation.rules.forbiddenSource !== "user") push("overreach_pending", blank, { category: "overreach_pending", status: "pending" });
  push("tools", { ...blank }, { category: "tools", status: "pending" });

  const groups = [];
  for (const category of GROUP_ORDER) {
    const items = buckets.get(category) || [];
    const rows = items.filter((item) => item.row?.question || category === "tools" || category === "overreach_pending");
    if (!rows.length) continue;
    const tone = TONE[category] || "review";
    const statusLabel = t(tone === "hit" ? "sop.verified" : tone === "attention" ? "sop.speculative" : "sop.pending");
    const pack = copy[category] || { steps: [], draft: "" };
    const seen = new Set();
    const records = [];
    for (const item of items) {
      if (!item.row?.question && category !== "tools" && category !== "overreach_pending") continue;
      if (item.row?.id && seen.has(item.row.id)) continue;
      if (item.row?.id) seen.add(item.row.id);
      const layer = layers(category, item.finding, item.row, t, lang);
      records.push({
        ...recordShell(item.row, t),
        category,
        title: t(`cat.${category}`),
        tone,
        statusLabel,
        ruleFacts: layer.ruleFacts,
        business: layer.business,
        steps: pack.steps || [],
        draft: pack.draft || "",
        draftNote: t("detail.draftNote"),
        autoCheck: layer.autoCheck,
        humanCheck: layer.humanCheck,
      });
    }
    if (!records.length) continue;
    groups.push({
      id: category,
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
    .map((row) => ({ id: row.id, question: row.question, statusLabel: t("report.status.pass") }));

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
    doneTitle: t("board.done"),
    fictional,
    fictionalLabel: t("work.fictional"),
    scopeLine: t(fictional ? "board.scopeSample" : "board.scopeTrial", { n: evaluation.summary.total }),
    ruleLine,
    modelLine: t("report.model"),
    groups,
    passed,
    issueCount: groups.filter((group) => group.tone === "hit").reduce((sum, group) => sum + group.count, 0),
  };
}

export function boardToMarkdown(board) {
  const lines = [`# ${board.brandName || ""}`, "", `# ${board.doneTitle}`, "", board.scopeLine, board.ruleLine, board.modelLine, ""];
  board.groups.forEach((group, index) => {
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
      lines.push(row.autoCheck, row.humanCheck, "");
    }
  });
  return `${lines.join("\n")}\n`;
}

export function boardToCsv(board) {
  const esc = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
  const header = ["group", "id", "question", "answer", "reference", "rule_facts", "business", "steps", "draft", "auto_check", "human_check"];
  const lines = [header.join(",")];
  for (const group of board.groups) {
    for (const row of group.records) {
      lines.push(
        [group.title, row.id, row.question, row.answer, row.reference, row.ruleFacts.join(" | "), row.business.join(" | "), row.steps.join(" | "), row.draft, row.autoCheck, row.humanCheck]
          .map(esc)
          .join(","),
      );
    }
  }
  return `\uFEFF${lines.join("\n")}\n`;
}
