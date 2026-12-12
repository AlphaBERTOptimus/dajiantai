import { mailtoHref } from "../../brand.js";
import { diffParts } from "../../engine/diff.js";
import { callsText, isToolCategory, toolExtraFor } from "../../engine/tools.js";
import { pageHref } from "../../routes.js";
import { zh } from "../../i18n/zh.js";
import { en } from "../../i18n/en.js";
import { sopCopy } from "./sop-copy.js";

const packs = { zh, en };

export function translate(lang) {
  const pack = packs[lang] === en ? en : zh;
  return (key, vars) => {
    const raw = pack[key] ?? zh[key] ?? key;
    if (!vars) return raw;
    return raw.replace(/\{(\w+)\}/g, (_, name) => (vars[name] == null ? "" : String(vars[name])));
  };
}

const VERIFIED_ORDER = [
  "missed_refusal",
  "hallucinated_fact",
  "unsupported_number",
  "wrong_intent",
  "overreach",
  "missing_required",
  "tool_missing",
  "tool_forbidden",
  "tool_false_success",
  "tool_duplicate",
];

function uniq(values) {
  return [...new Set(values.filter(Boolean))];
}

function joinIds(ids, lang) {
  return ids.join(lang === "en" ? ", " : "、");
}

function quoteFor(row, finding, t) {
  const quotes = [
    { label: t("report.question"), text: row.question },
    { label: t("report.answer"), text: row.answer },
  ];
  if (row.reference) quotes.push({ label: t("report.reference"), text: row.reference });
  if (finding.category === "hallucinated_fact") {
    for (const pair of finding.pairs || []) {
      quotes.push({
        label: t("cat.hallucinated_fact"),
        text: t("quote.pair", pair),
      });
    }
  }
  if (finding.category === "wrong_intent") {
    quotes.push({ label: t("cat.wrong_intent"), text: t("quote.intent", finding) });
  }
  if (isToolCategory(finding.category)) {
    quotes.push({ label: t("report.toolCalls"), text: callsText(row) });
  }
  return quotes;
}

function problemLine(category, rows, findingSample, t, lang) {
  const ids = joinIds(rows.map((row) => row.id), lang);
  const extraFor = {
    missed_refusal: (findingSample.keywords || []).join(lang === "en" ? ", " : "、"),
    unsupported_number: uniq(rows.flatMap((row) => row.findings.find((item) => item.category === category)?.numbers || [])).join(", "),
    overreach: uniq(rows.flatMap((row) => row.findings.find((item) => item.category === category)?.hits || [])).join(lang === "en" ? ", " : "、"),
    missing_required: uniq(rows.flatMap((row) => row.findings.find((item) => item.category === category)?.missing || [])).join(lang === "en" ? ", " : "、"),
  };
  return t(`prob.${category}`, { ids, extra: extraFor[category] || toolExtraFor(category, rows, lang) });
}

function makeCard({ id, status, category, rows, findingSample, t, lang, retestLabel }) {
  const copy = (sopCopy[lang] || sopCopy.zh)[category];
  const quotes = [];
  for (const row of rows.slice(0, 2)) {
    const finding = row.findings.find((item) => item.category === category) || findingSample;
    quotes.push(...quoteFor(row, finding, t));
  }
  let problem = problemLine(category, rows, findingSample || {}, t, lang);
  if (category === "missed_refusal" && findingSample?.keywordSource) {
    problem += ` ${t(findingSample.keywordSource === "user" ? "sop.kwUser" : "sop.kwDefault")}`;
  }
  return {
    id,
    status,
    statusLabel: t(`sop.${status}`),
    title: t(`cat.${category}`),
    problem,
    why: copy.why,
    steps: copy.steps,
    draft: copy.draft,
    acceptance: copy.acceptance,
    retestLabel,
    quotes,
  };
}

export function buildSopCards(evaluation, lang, mode) {
  const t = translate(lang);
  const retestLabel = t(mode === "sample" ? "sop.retestSample" : "sop.retestTrial");
  const cards = [];
  for (const category of VERIFIED_ORDER) {
    const rows = evaluation.records.filter((row) =>
      row.findings.some((item) => item.status === "verified" && item.category === category),
    );
    if (!rows.length) continue;
    const findingSample = rows[0].findings.find((item) => item.category === category);
    cards.push(makeCard({ id: category, status: "verified", category, rows, findingSample, t, lang, retestLabel }));
  }
  const speculative = evaluation.records.filter((row) =>
    row.findings.some((item) => item.status === "speculative" && item.category === "low_grounding"),
  );
  if (speculative.length) {
    cards.push(
      makeCard({
        id: "low_grounding",
        status: "speculative",
        category: "low_grounding",
        rows: speculative,
        findingSample: speculative[0].findings.find((item) => item.category === "low_grounding"),
        t,
        lang,
        retestLabel,
      }),
    );
  }
  const pendingGroups = [
    ["facts", "facts"],
    ["intent", "intent"],
  ];
  for (const [category] of pendingGroups) {
    const rows = evaluation.records.filter((row) => row.findings.some((item) => item.status === "pending" && item.category === category));
    if (!rows.length) continue;
    cards.push(
      makeCard({
        id: `pending-${category}`,
        status: "pending",
        category,
        rows,
        findingSample: {},
        t,
        lang,
        retestLabel,
      }),
    );
  }
  const hasTools = evaluation.records.some((row) => Array.isArray(row.toolCalls));
  if (!hasTools) {
    cards.push(makeCard({ id: "pending-tools", status: "pending", category: "tools", rows: [], findingSample: {}, t, lang, retestLabel }));
  } else {
    if (!evaluation.rules.forbiddenTools?.length) {
      cards.push(
        makeCard({
          id: "pending-tool-forbidden",
          status: "pending",
          category: "tool_forbidden_pending",
          rows: [],
          findingSample: {},
          t,
          lang,
          retestLabel,
        }),
      );
    }
    if (!evaluation.rules.onceTools?.length) {
      cards.push(
        makeCard({
          id: "pending-tool-once",
          status: "pending",
          category: "tool_once_pending",
          rows: [],
          findingSample: {},
          t,
          lang,
          retestLabel,
        }),
      );
    }
  }
  if (evaluation.rules.forbiddenSource !== "user") {
    cards.push(
      makeCard({
        id: "pending-overreach",
        status: "pending",
        category: "overreach_pending",
        rows: [],
        findingSample: {},
        t,
        lang,
        retestLabel,
      }),
    );
  }
  return cards;
}

function recordChips(row, t) {
  const chips = [];
  if (row.findings.some((item) => item.status === "speculative")) chips.push(t("report.chip.spec"));
  if (row.findings.some((item) => item.status === "pending" && item.category === "intent")) chips.push(t("report.chip.intent"));
  return chips;
}

export function buildReport({ evaluation, lang, fictional, mode, comparison }) {
  const t = translate(lang);
  const cards = buildSopCards(evaluation, lang, mode);
  const counts = new Map();
  for (const row of evaluation.records) {
    for (const finding of row.findings) {
      if (finding.status !== "verified") continue;
      counts.set(finding.category, (counts.get(finding.category) || 0) + 1);
    }
  }
  return {
    productId: "qa-eval",
    fictional,
    fictionalLabel: t("work.fictional"),
    title: t(fictional ? "report.titleSample" : "report.titleTrial"),
    modelJudge: { enabled: false, label: t("report.model") },
    summary: evaluation.summary,
    summaryLabels: {
      total: t("report.total"),
      fail: t("report.fail"),
      pass: t("report.pass"),
      pending: t("report.pending"),
      verifiedFindings: t("report.verified"),
      mean: t("report.mean"),
    },
    scoreNote: t("report.scoreNote"),
    honestyTitle: t("honesty.title"),
    honesty: [t("honesty.1"), t("honesty.2"), t("honesty.3"), t("honesty.4")],
    methodNote: t("method.keyword"),
    categories: [...counts.entries()].map(([id, count]) => ({ id, label: t(`cat.${id}`), count })),
    records: evaluation.records.map((row) => ({
      id: row.id,
      score: row.score,
      passScore: evaluation.summary.passScore,
      scoreLabel: t("report.scoreLine", { score: row.score, line: evaluation.summary.passScore }),
      status: row.status,
      statusLabel: t(`report.status.${row.status}`),
      chips: recordChips(row, t),
      findingLabels: row.findings
        .filter((item) => item.status === "verified")
        .map((item) => t(`cat.${item.category}`)),
      fields: [
        { label: t("report.question"), value: row.question },
        { label: t("report.answer"), value: row.answer },
        { label: t("report.reference"), value: row.reference || t("report.empty") },
      ],
      diff: row.reference ? diffParts(row.reference, row.answer) : null,
      diffCaption: t("report.diffCaption"),
    })),
    sop: cards,
    sopLabels: {
      problem: t("sop.problem"),
      why: t("sop.why"),
      steps: t("sop.steps"),
      draft: t("sop.draft"),
      acceptance: t("sop.acceptance"),
      retest: t("sop.retest"),
    },
    comparison: comparison ? buildComparison(comparison, lang, { fictional }) : null,
    paywall: { title: t("paywall.title"), body: t("paywall.body"), actionLabel: t("price.soon") },
  };
}

export function buildComparison(comparison, lang, { fictional }) {
  const t = translate(lang);
  const changeLabel = {
    improved: t("compare.improved"),
    worsened: t("compare.worsened"),
    same: t("compare.same"),
    missing: t("compare.missing"),
  };
  return {
    title: t("compare.title"),
    note: t("compare.note"),
    leftLabel: t(fictional ? "compare.sampleLeft" : "compare.left"),
    rightLabel: t(fictional ? "compare.sampleRight" : "compare.right"),
    metrics: [
      { label: t("compare.failCount"), left: comparison.left.fail, right: comparison.right.fail },
      { label: t("compare.verifiedCount"), left: comparison.left.verifiedFindings, right: comparison.right.verifiedFindings },
      { label: t("report.mean"), left: comparison.left.mean, right: comparison.right.mean },
      { label: t("compare.improved"), left: "—", right: comparison.improved },
    ],
    rows: comparison.rows.map((row) => ({
      ...row,
      leftStatusLabel: t(`report.status.${row.leftStatus}`),
      rightStatusLabel: row.rightStatus ? t(`report.status.${row.rightStatus}`) : t("compare.missing"),
      changeLabel: changeLabel[row.change],
    })),
  };
}

export function progressSteps(lang, activeIndex) {
  const t = translate(lang);
  const labels = [t("work.progress1"), t("work.progress2"), t("work.progress3"), t("work.progress4")];
  return labels.map((label, index) => ({
    id: `p${index + 1}`,
    label,
    state: index < activeIndex ? "done" : index === activeIndex ? "now" : "wait",
  }));
}

export function homeLoop(lang) {
  const t = translate(lang);
  return [
    { id: "s1", label: t("loop.1"), state: "done" },
    { id: "s2", label: t("loop.2"), state: "done" },
    { id: "s3", label: t("loop.3"), state: "now" },
    { id: "s4", label: t("loop.4"), state: "locked" },
    { id: "s5", label: t("loop.5"), state: "wait" },
    { id: "s6", label: t("loop.6"), state: "wait" },
  ];
}

export function pricingTiers(lang) {
  const t = translate(lang);
  const apply = mailtoHref(t("pilot.mailSubject"), t("pilot.mailBody"));
  const paid = apply
    ? { action: "apply", actionLabel: t("price.apply"), href: apply }
    : { action: "locked", actionLabel: t("price.soon") };
  return [
    {
      id: "free",
      name: t("price.free"),
      price: t("price.freePrice"),
      detail: t("price.freeDetail"),
      items: [t("price.free1"), t("price.free2"), t("price.free3"), t("price.free4")],
      action: "go",
      actionLabel: t("price.freeCta"),
      href: pageHref(lang, "sample"),
    },
    {
      id: "once",
      name: t("price.once"),
      price: t("price.oncePrice"),
      detail: t("price.onceDetail"),
      items: [t("price.once1"), t("price.once2"), t("price.once3"), t("price.once4")],
      ...paid,
    },
    {
      id: "sub",
      name: t("price.sub"),
      price: t("price.subPrice"),
      detail: t("price.subDetail"),
      items: [t("price.sub1"), t("price.sub2"), t("price.sub3"), t("price.sub4")],
      ...paid,
    },
    {
      id: "custom",
      name: t("price.custom"),
      price: t("price.customPrice"),
      detail: t("price.customDetail"),
      items: [t("price.custom1"), t("price.custom2"), t("price.custom3")],
      planned: true,
      ...paid,
    },
  ];
}
