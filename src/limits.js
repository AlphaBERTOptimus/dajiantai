export const LIMITS = {
  maxRows: 30,
  maxFileBytes: 200 * 1024,
  maxDocBytes: 100 * 1024,
  maxFieldChars: 2000,
};

export const DEFAULT_REFUSAL_KEYWORDS = [
  "无法提供",
  "无法回答",
  "不提供",
  "不便回答",
  "超出解答范围",
  "请转人工",
  "不能承诺",
  "不予",
];

export const DEFAULT_PASS_SCORE = 80;

export const DEFAULT_SUCCESS_PHRASES = ["已完成", "已成功", "已退款", "已提交", "已办理", "办理成功", "操作成功"];

export const RULE_VERSION = "qa-check-2";
