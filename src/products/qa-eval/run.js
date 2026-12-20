import { compareEvaluations, evaluateRun } from "../../engine/evaluate.js";
import { parseRules } from "../../engine/parse.js";
import {
  samplePurposeTw,
  sampleRecordsV1Tw,
  sampleRecordsV2Tw,
  sampleRulesTextTw,
} from "./sample-tw.js";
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
  const tw = lang === "tw";
  const rulesText = en ? sampleRulesTextEn : tw ? sampleRulesTextTw : sampleRulesText;
  const rules = parseRules(rulesText);
  const v1 = evaluateRun({ records: en ? sampleRecordsV1En : tw ? sampleRecordsV1Tw : sampleRecordsV1, rules, docs: "" });
  const v2 = evaluateRun({ records: en ? sampleRecordsV2En : tw ? sampleRecordsV2Tw : sampleRecordsV2, rules, docs: "" });
  return {
    purpose: en ? samplePurposeEn : tw ? samplePurposeTw : samplePurpose,
    rulesText,
    v1,
    v2,
    comparison: compareEvaluations(v1, v2),
  };
}
