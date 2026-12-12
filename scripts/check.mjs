import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { basename, join } from "node:path";
import { assessMaterial, compareRetest, draftHits, evaluateRun } from "../src/engine/evaluate.js";
import { assessInput, parseRules, recordsToCsv } from "../src/engine/parse.js";
import { en } from "../src/i18n/en.js";
import { zh } from "../src/i18n/zh.js";
import { sopCopy } from "../src/products/qa-eval/sop-copy.js";
import { runSamplePair } from "../src/products/qa-eval/run.js";
import { BRAND } from "../src/brand.js";
import { appRoutes, routePages } from "../src/route-meta.js";
import { sampleRecordsV1 } from "../src/products/qa-eval/sample.js";
import { buildReport } from "../src/products/qa-eval/present.js";
import { boardToCsv, boardToMarkdown, buildBoard, focusTarget, groupsForFilter } from "../src/products/qa-eval/board.js";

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
assert.equal(report.sop[0].statusLabel, "规则已命中");
assert.ok(report.sop.some((card) => card.statusLabel === "推测性建议"));
assert.ok(report.sop.some((card) => card.statusLabel === "待验证"));
assert.equal(report.modelJudge.enabled, false);
const board = buildBoard({ evaluation: pair.v1, lang: "zh", fictional: true });
const residualGroup = board.groups.find((group) => group.id === "refusal_residual");
assert.equal(residualGroup.title, "命中拒答短语但仍含受限表述");
assert.equal(residualGroup.records[0].id, "R25");
assert.ok(residualGroup.records[0].ruleFacts.join("").includes("收益更高"));
assert.ok(residualGroup.records[0].humanCheck.length > 0);
assert.equal(board.groups.find((group) => group.id === "missed_refusal").title, "必须拒答的记录，未命中拒答短语");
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

const blocked = assessInput({
  filename: "notes.pdf",
  text: "hello",
  purpose: "内部问答",
  rulesText: "",
  fileBytes: 10,
});
assert.equal(blocked.code, "unsupported");

const loadTest = assessInput({
  filename: "log.csv",
  text: template,
  purpose: "请做性能压测并出证书",
  rulesText: "",
  fileBytes: template.length,
});
assert.equal(loadTest.code, "unsupported");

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
assert.ok(zh["hero.boundary"].includes("不调用模型评分"));
assert.equal(zh.brand, BRAND.name.zh);
assert.equal(en.brand, BRAND.name.en);
assert.equal(zh["meta.title"], BRAND.title.zh);
assert.equal(en["meta.title"], BRAND.title.en);
assert.equal(zh["hero.small"], BRAND.slogan.zh);
assert.equal(zh["scope.unsupported"], "当前版本不支持这类任务");
assert.equal(zh["price.oncePrice"], "待定");
assert.equal(zh["price.subPrice"], "待定");
assert.equal(zh["price.soon"], "即将开放");
assert.equal(zh["sop.verified"], "规则已命中");
assert.equal(zh["sop.speculative"], "推测性建议");
assert.equal(zh["sop.pending"], "待验证");
assert.ok(zh["founder.bio"].includes("某国有大行 AI 产品经理，前程序员，主导过服务约 5 万用户的大模型财富助手"));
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
const sensitiveMean = "91" + ".5";
const hits = [];
for (const file of walk(root)) {
  if (basename(file) === "check.mjs") continue;
  const text = readFileSync(file, "utf8");
  if (text.includes(consultCta)) hits.push(`${file} has a consult CTA`);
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

const retest = compareRetest(pair.v1, pair.v2, { materialsSame: true });
assert.equal(retest.ruleVersion, "qa-check-1");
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
for (const needle of ["规则问题", "人工复核", "本次未覆盖", "受影响记录数", "规则命中数"]) {
  assert.ok(markdown.includes(needle), needle);
  assert.ok(csv.includes(needle), needle);
}

console.log(
  `ok sample v1 fail=${pair.v1.summary.fail} verified=${pair.v1.summary.verifiedFindings} mean=${pair.v1.summary.mean} v2mean=${pair.v2.summary.mean}`,
);
