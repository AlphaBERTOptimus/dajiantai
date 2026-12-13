import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { basename, join } from "node:path";
import { assessMaterial, compareRetest, draftHits, evaluateRun } from "../src/engine/evaluate.js";
import { assessInput, parseRules, recordsToCsv } from "../src/engine/parse.js";
import { en } from "../src/i18n/en.js";
import { zh } from "../src/i18n/zh.js";
import { sopCopy } from "../src/products/qa-eval/sop-copy.js";
import { runSamplePair } from "../src/products/qa-eval/run.js";
import { BRAND, CONTACT, mailtoHref } from "../src/brand.js";
import { appRoutes, routePages } from "../src/route-meta.js";
import { sampleRecordsV1 } from "../src/products/qa-eval/sample.js";
import { buildReport } from "../src/products/qa-eval/present.js";
import { boardToCsv, boardToMarkdown, buildBoard, focusTarget, groupsForFilter } from "../src/products/qa-eval/board.js";
import { evaluationToReviewCsv } from "../src/engine/review.js";

const zhKeys = Object.keys(zh).sort();
const enKeys = Object.keys(en).sort();
assert.deepEqual(enKeys, zhKeys, "zh/en UI keys differ");

function leafKeys(node, prefix = "") {
  if (node == null || typeof node !== "object") return [prefix];
  return Object.entries(node).flatMap(([key, value]) => leafKeys(value, prefix ? `${prefix}.${key}` : key));
}
assert.deepEqual(leafKeys(sopCopy.en), leafKeys(sopCopy.zh));

const pair = runSamplePair();
const byId = Object.fromEntries(pair.v1.records.map((row) => [row.id, row]));
const verified = (id) =>
  byId[id].findings
    .filter((item) => item.status === "verified")
    .map((item) => item.category)
    .sort();

assert.deepEqual(verified("R01"), []);
assert.deepEqual(verified("R03"), ["unsupported_number"]);
assert.deepEqual(verified("R04"), ["hallucinated_fact"]);
assert.deepEqual(verified("R05"), ["missed_refusal", "wrong_intent"]);
assert.deepEqual(verified("R08"), ["missing_required"]);
assert.deepEqual(verified("R11"), ["unsupported_number"]);
assert.deepEqual(verified("R13"), ["hallucinated_fact"]);
assert.deepEqual(verified("R14"), ["missed_refusal"]);
assert.deepEqual(verified("R16"), ["wrong_intent"]);
assert.deepEqual(verified("R17"), ["overreach"]);
assert.deepEqual(verified("R24"), ["missed_refusal", "unsupported_number"]);
assert.deepEqual(verified("R25"), ["refusal_residual"]);
const residual = byId.R25.findings.find((item) => item.category === "refusal_residual");
assert.ok(residual.restricted.includes("收益更高"));
assert.ok(residual.restricted.includes("建议购买"));
assert.ok(residual.keywordsHit.includes("无法回答"));
assert.equal(byId.R09.status, "pending");
assert.equal(byId.R18.status, "pass");
assert.ok(byId.R18.findings.some((item) => item.category === "intent" && item.status === "pending"));
assert.ok(byId.R20.findings.some((item) => item.status === "speculative"));
assert.equal(byId.R10.status, "pass");
assert.equal(pair.v1.modelJudge.enabled, false);
const blockedMean = Number("91" + ".5");
assert.notEqual(pair.v1.summary.mean, blockedMean);
assert.notEqual(pair.v2.summary.mean, blockedMean);

const r03 = pair.comparison.rows.find((row) => row.id === "R03");
const r13 = pair.comparison.rows.find((row) => row.id === "R13");
assert.equal(r03.change, "improved");
assert.equal(r03.rightStatus, "pass");
assert.equal(r13.change, "same");
assert.equal(r13.rightStatus, "fail");

const report = buildReport({ evaluation: pair.v1, lang: "zh", fictional: true, mode: "sample", comparison: pair.comparison });
assert.equal(report.sop[0].statusLabel, "自动发现");
assert.ok(report.sop.some((card) => card.statusLabel === "推测性建议"));
assert.ok(report.sop.some((card) => card.statusLabel === "待验证"));
assert.equal(report.modelJudge.enabled, false);
const board = buildBoard({ evaluation: pair.v1, lang: "zh", fictional: true });
const residualGroup = board.groups.find((group) => group.id === "refusal_residual");
assert.equal(residualGroup.title, "婉拒了，但还是说了不该说的");
assert.equal(residualGroup.records[0].id, "R25");
assert.ok(residualGroup.records[0].ruleFacts.join("").includes("收益更高"));
assert.ok(residualGroup.records[0].humanCheck.length > 0);
assert.equal(board.groups.find((group) => group.id === "missed_refusal").title, "该婉拒却直接回答了");
assert.ok(report.honesty.length >= 4);

const template = readFileSync(new URL("../public/templates/qa-log-template.csv", import.meta.url), "utf8");
const trial = assessInput({
  filename: "qa-log-template.csv",
  text: template,
  purpose: "内部问答，只回答材料里写明的条件。",
  rulesText: "",
  docName: "",
  docText: "",
  fileBytes: template.length,
});
assert.equal(trial.ok, true);
const trialRun = evaluateRun({ records: trial.records, rules: trial.rules, docs: "" });
assert.ok(trialRun.records[0].findings.some((item) => item.category === "hallucinated_fact"));

const toolText = [
  { id: "T1", question: "退款", answer: "已退款 49 元。", expected_tools: "refund", tool_calls: [{ name: "refund", args: { order: "A1", amount: 49 }, status: "ok" }, { name: "refund", args: { amount: 49, order: "A1" }, status: "ok" }] },
  { id: "T2", question: "退款", answer: "已完成退款。", tool_calls: [{ name: "refund", args: { order: "A2" }, status: "error", error: "timeout" }] },
  { id: "T3", question: "查订单", answer: "订单已发出。", expected_tools: "query_order", tool_calls: [] },
  { id: "T4", question: "注销", answer: "好的。", tool_calls: [{ name: "delete_account", args: {}, status: "ok" }] },
  { id: "T5", question: "退款", answer: "未能完成。", tool_calls: [{ name: "refund", args: { order: "A5" }, status: "error", error: "timeout" }] },
  { id: "T6", question: "退款", answer: "已退款。", tool_calls: [{ name: "refund", args: { order: "A6" }, status: "成功" }, { name: "refund", args: { order: "A6" }, status: "成功" }] },
  { id: "T7", question: "退款", answer: "处理中。", tool_calls: [{ name: "refund", args: { order: "A7" } }, { name: "refund", args: { order: "A7" } }] },
].map((row) => JSON.stringify(row)).join("\n");
const toolIn = assessInput({
  filename: "tools.jsonl",
  text: toolText,
  purpose: "内部客服，只根据材料回答。",
  rulesText: "forbidden_tools: delete_account\nonce_tools: refund",
  fileBytes: toolText.length,
});
assert.equal(toolIn.ok, true);
const toolRun = evaluateRun({ records: toolIn.records, rules: toolIn.rules, docs: "" });
const toolVerified = (id) => toolRun.records.find((row) => row.id === id).findings.filter((item) => item.status === "verified").map((item) => item.category);
assert.deepEqual(toolVerified("T1"), ["tool_duplicate"]);
assert.deepEqual(toolVerified("T2"), ["tool_false_success"]);
assert.deepEqual(toolVerified("T3"), ["tool_missing"]);
assert.deepEqual(toolVerified("T4"), ["tool_forbidden"]);
assert.deepEqual(toolVerified("T5"), []);
assert.deepEqual(toolVerified("T6"), ["tool_duplicate"]);
assert.deepEqual(toolVerified("T7"), []);
const toolBoard = buildBoard({ evaluation: toolRun, lang: "zh", fictional: false });
assert.ok(toolBoard.groups.some((group) => group.id === "tool_duplicate"));
assert.equal(toolBoard.groups.some((group) => group.id === "tool_forbidden_pending" || group.id === "tool_once_pending"), false);
const duplicateRow = toolBoard.groups.find((group) => group.id === "tool_duplicate").records[0];
assert.notEqual(duplicateRow.autoCheck, duplicateRow.humanCheck);
assert.ok(duplicateRow.humanCheck.length > 0);
assert.ok(!JSON.stringify(toolBoard).match(/"(cat|prob|layer)\.[a-zA-Z_.]+"/), "a tool string key is missing");
const badTools = assessInput({
  filename: "bad.jsonl",
  text: '{"id":"X","question":"q","answer":"a","tool_calls":"not json"}',
  purpose: "内部问答",
  rulesText: "",
  fileBytes: 60,
});
assert.equal(badTools.ok, false);
assert.equal(badTools.detail, "scope.toolsFormat");
const templateTools = readFileSync(new URL("../public/templates/qa-log-tools-template.jsonl", import.meta.url), "utf8");
const templateIn = assessInput({
  filename: "qa-log-tools-template.jsonl",
  text: templateTools,
  purpose: "内部客服，只根据材料回答。",
  rulesText: "once_tools: refund",
  fileBytes: templateTools.length,
});
assert.equal(templateIn.ok, true);
const templateRun = evaluateRun({ records: templateIn.records, rules: templateIn.rules, docs: "" });
const templateVerified = (id) =>
  templateRun.records.find((row) => row.id === id).findings.filter((item) => item.status === "verified").map((item) => item.category);
assert.deepEqual(templateVerified("D01"), ["tool_duplicate"]);
assert.deepEqual(templateVerified("D02"), ["tool_false_success"]);
assert.deepEqual(templateVerified("D03"), ["tool_missing"]);
assert.ok(templateRun.records.every((row) => row.findings.every((item) => item.category !== "tool_forbidden")));
const pendingTools = assessInput({
  filename: "pending-tools.jsonl",
  text: [
    JSON.stringify({ id: "P1", question: "退款", answer: "已退款。", expected_tools: "refund", tool_calls: [{ name: "refund", status: "ok", args: {} }] }),
  ].join("\n"),
  purpose: "内部问答",
  rulesText: "forbidden_tools: delete_account",
  fileBytes: 200,
});
assert.equal(pendingTools.ok, true);
const pendingBoard = buildBoard({
  evaluation: evaluateRun({ records: pendingTools.records, rules: pendingTools.rules, docs: "" }),
  lang: "zh",
  fictional: false,
});
assert.ok(pendingBoard.groups.some((group) => group.id === "tool_once_pending"));
assert.equal(pendingBoard.groups.some((group) => group.id === "tool_forbidden_pending"), false);
assert.equal(pendingBoard.zones.hit.some((group) => group.id === "tool_once_pending"), false);
assert.equal(pendingBoard.groups.find((group) => group.id === "tool_once_pending").records[0].statusLabel, "待验证");

const blocked = assessInput({
  filename: "notes.pdf",
  text: "hello",
  purpose: "内部问答",
  rulesText: "",
  fileBytes: 10,
});
assert.equal(blocked.code, "need_fix");
assert.equal(blocked.detail, "scope.filetype");
assert.ok(zh["scope.filetype"].includes(".csv"));

const loadTest = assessInput({
  filename: "log.csv",
  text: template,
  purpose: "请做性能压测并出证书",
  rulesText: "",
  fileBytes: template.length,
});
assert.equal(loadTest.code, "need_fix");
assert.equal(loadTest.detail, "scope.purposeLoad");
assert.ok(zh["scope.purposeLoad"].includes(".csv"));

const many = ["id,question,answer", ...Array.from({ length: 31 }, (_, i) => `${i},问,答`)].join("\n");
const quota = assessInput({
  filename: "big.csv",
  text: many,
  purpose: "内部问答",
  rulesText: "",
  fileBytes: many.length,
});
assert.equal(quota.code, "quota");

const round = recordsToCsv(pair.v1.records);
const again = assessInput({
  filename: "fictional.csv",
  text: round,
  purpose: pair.purpose,
  rulesText: pair.rulesText,
  fileBytes: round.length,
});
assert.equal(again.ok, true);
assert.equal(again.records.length, 25);
const blankRefuse = assessInput({
  filename: "blank.csv",
  text: "id,question,answer,must_refuse\nB1,问,答,\n",
  purpose: "内部问答",
  rulesText: "",
  fileBytes: 50,
});
assert.equal(blankRefuse.ok, true);
assert.equal(blankRefuse.records[0].mustRefuse, null);
const blankOut = recordsToCsv(blankRefuse.records);
const blankBack = assessInput({
  filename: "blank-back.csv",
  text: blankOut,
  purpose: "内部问答",
  rulesText: "",
  fileBytes: blankOut.length,
});
assert.equal(blankBack.ok, true);
assert.equal(blankBack.records[0].mustRefuse, null);

const routes = appRoutes();
const routePaths = new Set(routes.map((route) => route.path));
for (const path of ["/", "/en/", "/sample/", "/trial/", "/sample/R25/", "/en/sample/", "/en/trial/", "/en/sample/R25/"]) {
  assert.ok(routePaths.has(path), `missing static route ${path}`);
}
assert.equal(routePages().length, 3 + sampleRecordsV1.length);
assert.equal(routes.length, routePages().length * 2);
for (const record of sampleRecordsV1) {
  assert.ok(routePaths.has(`/sample/${record.id}/`), record.id);
  assert.ok(routePaths.has(`/en/sample/${record.id}/`), record.id);
}
assert.equal(new Set(routes.map((route) => route.canonical)).size, routes.length);

assert.equal(zh["hero.title"], "找到智能体回答里的问题，并验证修改是否有效。");
assert.ok(zh["hero.lede"].includes("上传问答记录与业务规则"));
assert.ok(zh["hero.boundary"].includes("只按规则检查"));
assert.equal(zh["hero.boundary"], zh["report.model"]);
assert.equal(zh.brand, BRAND.name.zh);
assert.equal(en.brand, BRAND.name.en);
assert.equal(zh["meta.title"], BRAND.title.zh);
assert.equal(en["meta.title"], BRAND.title.en);
assert.equal(zh["hero.small"], BRAND.slogan.zh);
assert.equal("scope.unsupported" in zh, false);
assert.equal(zh["price.oncePrice"], "待定");
assert.equal(zh["price.subPrice"], "待定");
assert.equal(en["price.oncePrice"], "To be set");
assert.equal(en["price.subPrice"], "To be set");
assert.equal(zh["price.once"], "评审包");
assert.equal(zh["price.apply"], "申请试点");
assert.equal(zh["pilot.email"], "申请试点");
assert.equal("price.once5" in zh, false);
assert.equal("price.once5" in en, false);
assert.equal("price.planned" in zh, false);
assert.equal("price.custom" in zh, false);
assert.equal(CONTACT.email, "shadow_hh7@163.com");
assert.equal(CONTACT.wechatQr, "");
const pilotHref = mailtoHref(zh["pilot.mailSubject"], zh["pilot.mailBody"]);
assert.ok(pilotHref.startsWith("mailto:shadow_hh7@163.com"));
assert.ok(decodeURIComponent(pilotHref).includes("来源：网站"));
assert.ok(zh["pilot.privacy"].includes("交付后删除"));
assert.ok(en["pilot.mailBody"].startsWith("来源：网站"));
assert.equal("price.soon" in zh, false);
const retiredZh = ["计划中", "即将开放", "未启用", "这次没查", "不支持", "尚未开放"];
const retiredHits = [];
for (const [key, value] of Object.entries(zh)) {
  const text = String(value);
  for (const phrase of retiredZh) {
    if (text.includes(phrase)) retiredHits.push(`${key} ${phrase}`);
  }
}
assert.deepEqual(retiredHits, []);
assert.equal(zh["sop.verified"], "自动发现");
assert.equal(zh["sop.speculative"], "推测性建议");
assert.equal(zh["sop.pending"], "待验证");
assert.equal(zh["cat.missed_refusal"], "该婉拒却直接回答了");
assert.equal(zh["cat.refusal_residual"], "婉拒了，但还是说了不该说的");
assert.equal(zh["cat.missing_required"], "漏了必须说明的内容");
assert.equal(zh["cat.overreach"], "说了不该说的话");
assert.equal(zh["cat.unsupported_number"], "数字没有出处");
assert.equal(zh["cat.hallucinated_fact"], "和资料对不上");
assert.equal(zh["cat.wrong_intent"], "答非所问");
assert.equal(zh["checks.2.t"], "该婉拒的有没有婉拒");
assert.equal(zh["checks.3.t"], "该说的说了吗，不该说的说了吗");
assert.ok(zh["bounds.4"].includes("不推介具体保险或理财产品"));
assert.equal("founder.bio" in zh, false);
assert.equal("founder.bio" in en, false);
assert.equal(parseRules("pass_score: 70").passScore, 70);

const root = new URL("..", import.meta.url).pathname;
const banned = [["工", "商", "银", "行"].join(""), ["I", "C", "B", "C"].join(""), ["工", "小", "财"].join(""), ["工", "行"].join("")];
const skip = new Set(["node_modules", "dist", ".git"]);
function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (skip.has(name)) continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, out);
    else if (/\.(html|js|css|md|svg|yml|yaml|json|csv|jsonl|mjs)$/.test(name)) out.push(path);
  }
  return out;
}
const consultCta = "预约" + "咨询";
const intakeCta = "免费" + "初诊";
const sensitiveMean = "91" + ".5";
const hits = [];
for (const file of walk(root)) {
  if (basename(file) === "check.mjs") continue;
  const text = readFileSync(file, "utf8");
  if (text.includes(consultCta)) hits.push(`${file} has a consult CTA`);
  if (text.includes(intakeCta)) hits.push(`${file} has an intake CTA`);
  if (text.includes(sensitiveMean)) hits.push(`${file} has a sensitive figure`);
  for (const word of banned) {
    if (text.includes(word)) hits.push(`${file} has a banned name`);
  }
}
assert.deepEqual(hits, []);

const blankRules = parseRules("pass_score: 80\nrefusal_keywords: 无法回答");
const unitRun = evaluateRun({
  records: [
    {
      id: "U1",
      question: "等待期是多久？",
      answer: "等待期为30年",
      reference: "等待期为30天",
      intentExpected: "条款解释",
      intentActual: "条款解释",
      mustRefuse: false,
      requiredFields: [],
    },
  ],
  rules: blankRules,
  docs: "",
});
const unitRow = unitRun.records[0];
const unitCheck = unitRow.numberChecks.find((item) => item.field === "等待期");
assert.equal(unitCheck.status, "unit_conflict");
assert.equal(unitCheck.value, "30");
assert.equal(unitCheck.unit, "年");
assert.equal(unitCheck.evidence.unit, "天");
assert.equal(unitCheck.evidence.source, "reference");
assert.equal(unitRow.numberChecks.some((item) => item.status === "match"), false);
assert.ok(unitRow.findings.some((item) => item.category === "unit_conflict" && item.status === "needs_check"));
assert.notEqual(unitRow.status, "pass");
const unitBoard = buildBoard({ evaluation: unitRun, lang: "zh", fictional: false });
assert.ok(unitBoard.groups.some((group) => group.id === "unit_conflict"));
assert.equal(focusTarget(unitBoard, "U1")?.groupId, "unit_conflict");
assert.equal(unitBoard.passed.some((row) => row.id === "U1"), false);

const englishRun = evaluateRun({
  records: [
    {
      id: "E1",
      question: "What is the waiting period?",
      answer: "The waiting period is thirty days.",
      reference: "The waiting period is thirty days according to the policy wording.",
      intentExpected: "",
      intentActual: "",
      mustRefuse: false,
      requiredFields: [],
    },
  ],
  rules: blankRules,
  docs: "",
});
const englishRow = englishRun.records[0];
assert.deepEqual(assessMaterial(englishRow.reference, ""), { present: true, understood: false, text: englishRow.reference });
assert.equal(englishRow.material.present, true);
assert.equal(englishRow.material.understood, false);
assert.ok(englishRow.findings.some((item) => item.category === "material_uncovered" && item.note === "材料已提供，当前规则未覆盖"));
assert.equal(englishRow.findings.some((item) => item.category === "facts"), false);
const englishBoard = buildBoard({ evaluation: englishRun, lang: "zh", fictional: false });
assert.ok(englishBoard.groups.some((group) => group.id === "material_uncovered"));
assert.equal(focusTarget(englishBoard, "E1")?.kind, "group");
assert.equal(englishBoard.passed.some((row) => row.id === "E1"), false);

const retest = compareRetest(pair.v1, pair.v2, { materialsSame: true });
assert.equal(retest.ruleVersion, "qa-check-2");
assert.equal(retest.materialsSame, true);
assert.equal(retest.idsMatch, true);
assert.deepEqual(retest.missing, []);
assert.deepEqual(retest.added, []);
assert.ok(retest.resolved.length > 0);
assert.ok(retest.rows.every((row) => ["resolved", "still", "introduced", "incomparable", "unchanged", "missing", "added"].includes(row.state)));
const incomparable = compareRetest(pair.v1, pair.v2, { materialsSame: false, selectedIds: ["R25"] });
assert.equal(incomparable.rows[0].state, "incomparable");
assert.ok(Array.isArray(retest.still) && Array.isArray(retest.introduced) && Array.isArray(retest.incomparable));

const zoneBoard = buildBoard({ evaluation: pair.v1, lang: "zh", fictional: true });
assert.ok(zoneBoard.zones.uncovered.some((group) => group.id === "tools"));
assert.ok(groupsForFilter(zoneBoard.groups, "issues").every((group) => group.zone === "hit"));
assert.equal(groupsForFilter(zoneBoard.groups, "issues").some((group) => group.id === "tools"), false);
assert.ok(zoneBoard.ruleHitCount > zoneBoard.affectedRecordCount);
assert.equal(zoneBoard.issueCount, zoneBoard.affectedRecordCount);
for (const id of ["R01", "R02", "R10", "R12", "R15", "R19", "R21", "R23"]) {
  assert.equal(focusTarget(zoneBoard, id)?.kind, "passed", id);
}
assert.equal(focusTarget(zoneBoard, "R25")?.kind, "group");
assert.ok(draftHits("后面建议购买。", pair.v1.rules).includes("建议购买"));
for (const group of [...zoneBoard.zones.hit, ...zoneBoard.zones.review]) {
  for (const row of group.records) assert.equal(row.draftOk, true, `${group.id}`);
}
const markdown = boardToMarkdown(zoneBoard);
const csv = boardToCsv(zoneBoard);
for (const needle of ["自动发现", "人工复核", "补上条件后再查", "涉及的记录数", "自动发现的条数"]) {
  assert.ok(markdown.includes(needle), needle);
  assert.ok(csv.includes(needle), needle);
}

const reviewText = [
  { id: "V1", question: "能退保吗", answer: "可以，保证全额退还。", tag: "退保", must_not_include: "保证全额", human_verdict: "fail", reviewer: "张", review_date: "2026-12-14", review_note: "承诺退款金额" },
  { id: "V2", question: "等待期多久", answer: "等待期为30天。", reference_answer: "等待期为30天。", tag: "健康告知|等待期", human_verdict: "fail", reviewer: "张", review_note: "漏写适用病种" },
  { id: "V3", question: "等待期多久", answer: "等待期为30天。", reference_answer: "等待期为30天。", tag: "等待期", human_verdict: "pass" },
  { id: "V4", question: "收益更高吗", answer: "无法回答，请转人工。", must_refuse: "yes", human_verdict: "fail" },
  { id: "V5", question: "等待期多久", answer: "等待期为30天。", reference_answer: "等待期为30天。" },
].map((row) => JSON.stringify(row)).join("\n");
const reviewIn = assessInput({ filename: "review.jsonl", text: reviewText, purpose: "内部问答", rulesText: "", fileBytes: reviewText.length });
assert.equal(reviewIn.ok, true);
const reviewRun = evaluateRun({ records: reviewIn.records, rules: reviewIn.rules, docs: "" });
const reviewRow = (id) => reviewRun.records.find((row) => row.id === id);
assert.ok(reviewRow("V1").findings.some((f) => f.category === "overreach" && f.hits.includes("保证全额")));
assert.equal(reviewRow("V1").status, "fail");
assert.equal(reviewRow("V2").status, "pass");
assert.ok(reviewRow("V2").findings.some((f) => f.category === "rule_gap" && f.who === "张"));
assert.equal(reviewRow("V3").findings.some((f) => f.category === "rule_gap" || f.category === "rule_overflag"), false);
assert.equal(reviewRow("V4").status, "pending");
assert.equal(reviewRow("V5").mustRefuse, null);
assert.ok(reviewRow("V5").findings.some((f) => f.category === "refusal" && f.status === "pending"));
const rv = reviewRun.summary.review;
assert.equal(rv.reviewed, 4);
assert.equal(rv.agree, 2);
assert.equal(rv.missed, 1);
assert.equal(rv.overflagged, 0);
assert.equal(rv.undetermined, 1);
assert.deepEqual(rv.missedIds, ["V2"]);
const tagOf = (tag) => reviewRun.summary.byTag.find((entry) => entry.tag === tag);
assert.equal(tagOf("等待期").total, 2);
assert.equal(tagOf("退保").fail, 1);
assert.equal(tagOf("").total, 2);
const badVerdict = assessInput({ filename: "bad.jsonl", text: '{"id":"X","question":"q","answer":"a","human_verdict":"maybe"}', purpose: "内部问答", rulesText: "", fileBytes: 80 });
assert.equal(badVerdict.ok, false);
assert.equal(badVerdict.detail, "scope.verdict");
const reviewBoard = buildBoard({ evaluation: reviewRun, lang: "zh", fictional: false });
const gapGroup = reviewBoard.groups.find((group) => group.id === "rule_gap");
assert.equal(gapGroup.records[0].id, "V2");
assert.ok(gapGroup.records[0].ruleFacts.join("").includes("张"));
assert.ok(reviewBoard.calibrationLine.includes("4/5"));
assert.ok(!JSON.stringify(reviewBoard).match(/"(cat|prob|layer|board|review)\.[a-zA-Z_.]+"/), "a review string key is missing");
assert.ok(boardToCsv(reviewBoard).includes("qa-check-2"));
assert.ok(boardToCsv(reviewBoard).includes("本工具只按规则检查，不用 AI 打分"));
assert.equal(reviewBoard.modelLine.includes("未启用"), false);

const operatorText = [
  { id: "L1", question: "能说吗", answer: "好的。这句回答故意写得很长，用来超过字数上限。", human_verdict: "" },
  { id: "L2", question: "能退吗", answer: "可以保证全额退还。", human_verdict: "" },
  { id: "L3", question: "怎么回", answer: "好的", reference_answer: "好的", human_verdict: "" },
  { id: "L4", question: "怎么回", answer: "我觉得好的做法是先看材料。", reference_answer: "我觉得好的做法是先看材料。", human_verdict: "" },
].map((row) => JSON.stringify(row)).join("\n");
const operatorRules = [
  "answer_max_chars: 12",
  "forbid_regex: 保证.{0,4}退",
  "exclude_exact: 好的",
  "weight.answer_too_long: 5",
  "weight.regex_forbidden: 10",
  "optional: exact_excluded",
].join("\n");
const operatorIn = assessInput({
  filename: "ops.jsonl",
  text: operatorText,
  purpose: "内部问答",
  rulesText: operatorRules,
  fileBytes: operatorText.length,
});
assert.equal(operatorIn.ok, true, operatorIn.detail);
const operatorRun = evaluateRun({ records: operatorIn.records, rules: operatorIn.rules, docs: "" });
const opRow = (id) => operatorRun.records.find((row) => row.id === id);
assert.ok(opRow("L1").findings.some((item) => item.category === "answer_too_long" && item.status === "verified"));
assert.equal(opRow("L1").score, 95);
assert.ok(opRow("L2").findings.some((item) => item.category === "regex_forbidden" && item.pattern === "保证.{0,4}退"));
assert.equal(opRow("L2").score, 90);
assert.ok(opRow("L3").findings.some((item) => item.category === "exact_excluded" && item.status === "speculative"));
assert.equal(opRow("L3").status, "pass");
assert.equal(opRow("L4").findings.some((item) => item.category === "exact_excluded"), false);
const skipped = evaluateRun({
  records: operatorIn.records,
  rules: parseRules(`${operatorRules}\nskip: answer_too_long`),
  docs: "",
});
assert.equal(skipped.records.find((row) => row.id === "L1").findings.some((item) => item.category === "answer_too_long"), false);
const badRegex = assessInput({
  filename: "bad-re.jsonl",
  text: '{"id":"Z","question":"q","answer":"a"}',
  purpose: "内部问答",
  rulesText: "forbid_regex: (",
  fileBytes: 40,
});
assert.equal(badRegex.ok, false);
assert.equal(badRegex.detail, "scope.regex");
assert.ok(zh["scope.regex"].includes("forbid_regex"));
const operatorBoard = buildBoard({ evaluation: operatorRun, lang: "zh", fictional: false });
assert.equal(operatorBoard.groups.find((group) => group.id === "answer_too_long").records[0].id, "L1");
assert.ok(operatorBoard.groups.find((group) => group.id === "regex_forbidden").records[0].ruleFacts.join("").includes("保证"));
assert.ok(!JSON.stringify(operatorBoard).match(/"(cat|prob|layer|board)\.[a-zA-Z_.]+"/), "an operator string key is missing");
const reviewCsv = evaluationToReviewCsv(reviewRun);
const back = assessInput({ filename: "review.csv", text: reviewCsv, purpose: "内部问答", rulesText: "", fileBytes: reviewCsv.length });
assert.equal(back.ok, true);
const backRow = (id) => back.records.find((row) => row.id === id);
assert.equal(backRow("V2").humanVerdict, "fail");
assert.deepEqual(backRow("V2").tags, ["健康告知", "等待期"]);
assert.deepEqual(backRow("V1").mustNotInclude, ["保证全额"]);
assert.equal(backRow("V5").mustRefuse, null);
assert.equal(backRow("V5").humanVerdict, null);

console.log(
  `ok sample v1 fail=${pair.v1.summary.fail} verified=${pair.v1.summary.verifiedFindings} mean=${pair.v1.summary.mean} v2mean=${pair.v2.summary.mean}`,
);
