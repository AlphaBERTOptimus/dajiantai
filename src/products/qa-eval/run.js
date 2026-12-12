import { compareEvaluations, evaluateRun } from "../../engine/evaluate.js";
import { parseRules } from "../../engine/parse.js";
import { samplePurpose, sampleRecordsV1, sampleRecordsV2, sampleRulesText } from "./sample.js";

export function runSamplePair() {
  const rules = parseRules(sampleRulesText);
  const v1 = evaluateRun({ records: sampleRecordsV1, rules, docs: "" });
  const v2 = evaluateRun({ records: sampleRecordsV2, rules, docs: "" });
  return {
    purpose: samplePurpose,
    rulesText: sampleRulesText,
    v1,
    v2,
    comparison: compareEvaluations(v1, v2),
  };
}
