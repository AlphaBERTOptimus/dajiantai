/** Rename the product by editing this object only. */
export const BRAND = {
  name: { zh: "答鉴台", en: "Dajiantai" },
  title: {
    zh: "答鉴台｜智能体问答检查与复测",
    en: "Dajiantai | Agent Q&A checks and retests",
  },
  slogan: {
    zh: "发现回答里的问题，让每次修改有据可查。",
    en: "Find the problem in an answer, and make every change traceable.",
  },
  description: {
    zh: "上传问答记录和业务规则，查看问题证据、修复步骤与复测结果。当前版本采用规则检查，不调用模型评分。",
    en: "Upload a Q&A log and the business rules. See the evidence, the fix steps, and the retest result. This version uses rule checks and does not call a model to score.",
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
