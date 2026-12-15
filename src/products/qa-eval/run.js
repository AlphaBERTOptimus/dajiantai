import { compareEvaluations, evaluateRun } from "../../engine/evaluate.js";
import { parseRules } from "../../engine/parse.js";
import {
  samplePurpose,
  samplePurposeEn,
  sampleRecordsV1,
  sampleRecordsV1En,
  sampleRecordsV2,
  sampleRecordsV2En,
  sampleRulesText,
  sampleRulesTextEn,
} from "./sample.js";

export function runSamplePair(lang = "zh") {
  const en = lang === "en";
  const rulesText = en ? sampleRulesTextEn : sampleRulesText;
  const rules = parseRules(rulesText);
  const v1 = evaluateRun({ records: en ? sampleRecordsV1En : sampleRecordsV1, rules, docs: "" });
  const v2 = evaluateRun({ records: en ? sampleRecordsV2En : sampleRecordsV2, rules, docs: "" });
  return {
    purpose: en ? samplePurposeEn : samplePurpose,
    rulesText,
    v1,
    v2,
    comparison: compareEvaluations(v1, v2),
  };
}
