/** Rename the product by editing this object only. */
export const BRAND = {
  name: { zh: "答鉴台", en: "Dajiantai", tw: "答鑑台" },
  title: {
    zh: "答鉴台｜智能体问答检查与复测",
    tw: "答鑑台｜智能體問答檢查與複測",
    en: "Dajiantai | Agent Q&A checks and retests",
  },
  slogan: {
    zh: "发现回答里的问题，让每次修改有据可查。",
    tw: "發現回答裡的問題，讓每次修改有據可查。",
    en: "Find the problem in an answer, and make every change traceable.",
  },
  description: {
    zh: "上传问答记录和业务规则，查看问题证据、修复步骤与复测结果。本工具只按规则检查，不用 AI 打分。",
    tw: "上傳問答記錄和業務規則，查看問題證據、修復步驟與複測結果。本工具只按規則檢查，不用 AI 打分。",
    en: "Upload a Q&A log and the business rules. See the evidence, the fix steps, and the retest result. This tool checks with rules only, and does not use AI to score.",
  },
  fileSlug: "dajiantai",
};

/** Empty wechatQr hides the QR block. Email drives the pilot mailto. */
export const CONTACT = {
  email: "shadow_hh7@163.com",
  wechatQr: "",
};

export function mailtoHref(subject, body) {
  if (!CONTACT.email) return "";
  return `mailto:${CONTACT.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
