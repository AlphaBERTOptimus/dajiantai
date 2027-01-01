import { BRAND } from "./brand.js";
import { sampleRecordsV1 } from "./products/qa-eval/sample.js";
import { pageHref, parseRoute } from "./routes.js";
import { SEO_PAGES, seoCounterpart, seoPage, seoPath } from "./pages/seo-data.js";

export const SITE_ORIGIN = "https://dajiantai.onrender.com";

const copy = {
  zh: {
    htmlLang: "zh-CN",
    locale: "zh_CN",
    homeTitle: BRAND.title.zh,
    homeDescription: "上传问答记录与业务规则，查看证据、处理步骤和复测结果。本工具只按规则检查，不用 AI 打分。",
    sampleTitle: `${BRAND.name.zh}｜示例检查`,
    sampleDescription: "在虚构示例上查看规则检查的证据、修复步骤和复测结果。问答记录不会上传。",
    recordTitle: (id) => `${BRAND.name.zh}｜示例 ${id}`,
    recordDescription: (id) => `虚构示例记录 ${id} 的规则检查结果、证据和修复步骤。问答记录不会上传。`,
    trialTitle: `${BRAND.name.zh}｜本地试跑`,
    trialDescription: "填你智能体的 API 地址，自动跑免费 20 条案例出报告；也可上传问答记录在浏览器里检查。",
    noscript: `${BRAND.name.zh}需要在浏览器里运行。问答记录不会上传。请启用 JavaScript。`,
    notFoundTitle: `页面不存在｜${BRAND.name.zh}`,
    notFoundDescription: "这个地址没有对应页面。返回答鉴台首页。",
  },
  tw: {
    htmlLang: "zh-TW",
    locale: "zh_TW",
    homeTitle: BRAND.title.tw,
    homeDescription: "上傳問答記錄與業務規則，查看證據、處理步驟和複測結果。本工具只按規則檢查，不用 AI 打分。",
    sampleTitle: `${BRAND.name.tw}｜示例檢查`,
    sampleDescription: "在虛構示例上查看規則檢查的證據、修復步驟和複測結果。問答記錄不會上傳。",
    recordTitle: (id) => `${BRAND.name.tw}｜示例 ${id}`,
    recordDescription: (id) => `虛構示例記錄 ${id} 的規則檢查結果、證據和修復步驟。問答記錄不會上傳。`,
    trialTitle: `${BRAND.name.tw}｜本地試跑`,
    trialDescription: "填你智能體的 API 地址，自動跑免費 20 條案例出報告；也可上傳問答記錄在瀏覽器裡檢查。",
    noscript: `${BRAND.name.tw}需要在瀏覽器裡運行。問答記錄不會上傳。請啟用 JavaScript。`,
    notFoundTitle: `頁面不存在｜${BRAND.name.tw}`,
    notFoundDescription: "這個地址沒有對應頁面。返回答鑑台首頁。",
  },
  en: {
    htmlLang: "en",
    locale: "en_US",
    homeTitle: BRAND.title.en,
    homeDescription: "Upload a Q&A log and the business rules. See the evidence, the handling steps, and the retest. This tool checks with rules only, and does not use AI to score.",
    sampleTitle: `${BRAND.name.en} | Sample check`,
    sampleDescription: "Rule-check evidence, fix steps, and the retest on the fictional sample. Q&A logs are not uploaded.",
    recordTitle: (id) => `${BRAND.name.en} | Sample ${id}`,
    recordDescription: (id) => `Rule-check result, evidence, and fix steps for fictional sample ${id}. Q&A logs are not uploaded.`,
    trialTitle: `${BRAND.name.en} | Local trial`,
    trialDescription: "Enter your agent's API address and run the free 20 cases automatically, or upload a Q&A log to check in the browser.",
    noscript: `${BRAND.name.en} runs in the browser. Q&A logs are not uploaded. Enable JavaScript.`,
    notFoundTitle: `Page not found | ${BRAND.name.en}`,
    notFoundDescription: "There is no page at this address. Return to the Dajiantai home page.",
  },
};

export const PRESALE_META = {
  en: {
    title: "AI Agent Pre-Launch Evaluation Kit — 300 Core Cases | Dajiantai",
    description: "Pre-sale: 300 fictional evaluation cases for customer-facing AI agents — support 50, sales 50, finance 200, with expected behavior, forbidden claims, severity, scoring sheet, report template, and retest SOP. Individual $129, Team $249. Download 20 free sample cases.",
  },
  tw: {
    title: "智能體上線前評測包 — 300 條核心案例｜答鑑台",
    description: "預售：300 條虛構評測案例，面向客服、銷售與金融智能體（客服 50、銷售 50、金融 200），含期望行為、禁止說法、嚴重程度、評分表、報告模板與複測流程。個人版 ¥899，團隊版 ¥1,699。免費下載 20 條樣例。",
  },
  zh: {
    title: "智能体上线前评测包 — 300 条核心案例｜答鉴台",
    description: "预售：300 条虚构评测案例，面向客服、销售与金融智能体（客服 50、销售 50、金融 200），含期望行为、禁止说法、严重程度、评分表、报告模板与复测流程。个人版 ¥899，团队版 ¥1,699。免费下载 20 条样例。",
  },
};

export const PRESALE_SUB_META = {
  en: {
    cases: {
      title: "The 300 Cases — AI Agent Evaluation Kit | Dajiantai",
      description: "300 fictional evaluation cases in 21 failure categories across support, sales, and finance. 76 critical. Download 20 free sample cases.",
    },
    pricing: {
      title: "Pricing — AI Agent Evaluation Kit | Dajiantai",
      description: "Pre-sale pricing for the AI Agent Pre-Launch Evaluation Kit: Individual $129, Team $249, one-time. Reserve by email, pay only when it ships.",
    },
    "sample-report": {
      title: "Sample Report — AI Agent Evaluation Kit | Dajiantai",
      description: "A worked sample evaluation report: fictional wealth-advisor agent, first run do-not-ship with 21 issues and 6 critical, then ship-with-conditions after a same-wording retest.",
    },
  },
  tw: {
    cases: {
      title: "300 條案例 — 智能體上線前評測包｜答鑑台",
      description: "300 條虛構評測案例，21 類失敗，覆蓋客服、銷售、金融，其中 76 條嚴重。免費下載 20 條樣例。",
    },
    pricing: {
      title: "定價 — 智能體上線前評測包｜答鑑台",
      description: "智能體上線前評測包預售定價：個人版 ¥899，團隊版 ¥1,699，一次性。先留資預訂，交付時再付款。",
    },
    "sample-report": {
      title: "樣例報告 — 智能體上線前評測包｜答鑑台",
      description: "一份完整的樣例評測報告：虛構財富顧問智能體，首測不建議上線（21 個問題、6 個嚴重），同題複測後有條件上線。",
    },
  },
  zh: {
    cases: {
      title: "300 条案例 — 智能体上线前评测包｜答鉴台",
      description: "300 条虚构评测案例，21 类失败，覆盖客服、销售、金融，其中 76 条严重。免费下载 20 条样例。",
    },
    pricing: {
      title: "定价 — 智能体上线前评测包｜答鉴台",
      description: "智能体上线前评测包预售定价：个人版 ¥899，团队版 ¥1,699，一次性。先留资预订，交付时再付款。",
    },
    "sample-report": {
      title: "样例报告 — 智能体上线前评测包｜答鉴台",
      description: "一份完整的样例评测报告：虚构财富顾问智能体，首测不建议上线（21 个问题、6 个严重），同题复测后有条件上线。",
    },
  },
};

export function routePages() {
  return ["home", "sample", "trial", "integrations", "subscribe", "leaderboard", "checklist", "login", ...sampleRecordsV1.map((record) => `record:${record.id}`)];
}

const EXTRA_META={zh:{integrations:["平台接入指引｜答鉴台","案例 CSV 导出导入百炼、Dify、千帆、腾讯云 ADP、Langfuse 等平台，或连接 API 直接跑测。"],subscribe:["订阅工作台｜答鉴台","订阅预订意向：每月完整 300 条跑测与复测，报告留档。在线收款尚未开通，预订不收费。"],leaderboard:["智能体上线前验收榜单｜答鉴台","只收授权实测，同一套 300 条案例与评分口径；页面样本为虚构演示，非真实排名。"]},tw:{integrations:["平台接入指引｜答鑑台","案例 CSV 匯出匯入百煉、Dify 等平台，或連結 API 直接跑測。"],subscribe:["訂閱工作台｜答鑑台","訂閱預訂意向，在線收款尚未開通，預訂不收費。"],leaderboard:["智能體上線前驗收榜單｜答鑑台","只收授權實測；頁面樣本為虛構演示，非真實排名。"]},en:{integrations:["Platform integration guide | Dajiantai","Export cases as CSV into Bailian, Dify, Qianfan, Tencent ADP or Langfuse, or connect your agent API."],subscribe:["Subscription workspace | Dajiantai","Reserve a monthly full 300-case run plus retest. Online payment not live yet; reserving is free."],leaderboard:["Pre-launch acceptance leaderboard | Dajiantai","Authorized tests only, same 300 cases and scoring; samples shown are fictional, not a real ranking."]}};
export function routeMeta(lang, page) {
  const text = copy[lang] || copy.zh;
  const path = pageHref(lang, page);
  let title = text.homeTitle;
  let description = text.homeDescription;
  if (page === "sample") {
    title = text.sampleTitle;
    description = text.sampleDescription;
  } else if (page === "trial") {
    title = text.trialTitle;
    description = text.trialDescription;
  } else if (EXTRA_META[lang]?.[page]) { [title, description] = EXTRA_META[lang][page]; } else if (page === "presale") {
    title = PRESALE_META[lang].title;
    description = PRESALE_META[lang].description;
  } else if (page.startsWith("presale:")) {
    const sub = PRESALE_SUB_META[lang][page.slice(8)] || PRESALE_META[lang];
    title = sub.title;
    description = sub.description;
  } else if (page === "checklist") {
    title = lang === "en" ? "AI agent 12-item self-check | Dajiantai" : lang === "tw" ? "智能體免費 12 項自查｜答鑑台" : "智能体免费 12 项自查｜答鉴台";
    description = lang === "en" ? "Free 12-item pre-launch checklist with a shareable result link. Nothing stored server-side." : lang === "tw" ? "免費 12 項上線前自查，產生可分享報告連結，結果只編碼在連結裡，不收集個人資訊。" : "免费 12 项上线前自查，生成可分享报告链接，结果只编码在链接里，不收集个人信息。";
  } else if (page === "login") {
    title = lang === "en" ? "Sign in | Dajiantai" : lang === "tw" ? "登入｜答鑑台" : "登录注册｜答鉴台";
    description = lang === "en" ? "Sign-in is not open yet. The free trial needs no account." : lang === "tw" ? "登入暫未開放，免費試跑不用登入。" : "登录暂未开放，免费试跑不用登录。";
  } else if (page.startsWith("seo:")) {
    const sp = seoPage(page.slice(4).split("/")[1], lang);
    if (sp) { title = `${sp.title}｜${lang === "en" ? "Dajiantai" : lang === "tw" ? "答鑑台" : "答鉴台"}`; description = sp.description; }
  } else if (page === "not-found") {
    title = text.notFoundTitle;
    description = text.notFoundDescription;
  } else if (page.startsWith("record:")) {
    const id = page.slice("record:".length);
    title = text.recordTitle(id);
    description = text.recordDescription(id);
  }
  const zhPath = pageHref("zh", page);
  const twPath = pageHref("tw", page);
  const enPath = pageHref("en", page);
  let alternates = {
    "zh-CN": `${SITE_ORIGIN}${zhPath}`,
    "zh-TW": `${SITE_ORIGIN}${twPath}`,
    en: `${SITE_ORIGIN}${enPath}`,
    "x-default": `${SITE_ORIGIN}${zhPath}`,
  };
  if (page.startsWith("seo:")) {
    const slug = page.slice(4).split("/")[1];
    const zhPage = seoCounterpart(slug, "zh");
    const twPage = seoCounterpart(slug, "tw");
    const enPage = seoCounterpart(slug, "en");
    alternates = { "x-default": `${SITE_ORIGIN}${seoPath(zhPage || twPage || enPage)}` };
    if (zhPage) alternates["zh-CN"] = `${SITE_ORIGIN}${seoPath(zhPage)}`;
    if (twPage) alternates["zh-TW"] = `${SITE_ORIGIN}${seoPath(twPage)}`;
    if (enPage) alternates.en = `${SITE_ORIGIN}${seoPath(enPage)}`;
  }
  return {
    lang,
    page,
    path,
    htmlLang: text.htmlLang,
    title,
    description,
    siteName: BRAND.name[lang] || BRAND.name.zh,
    canonical: `${SITE_ORIGIN}${path}`,
    alternates,
    ogLocale: text.locale,
    ogLocaleAlternate: lang === "en" ? copy.zh.locale : copy.en.locale,
    noscript: text.noscript,
    robots: page === "not-found" || page === "login" ? "noindex" : "index, follow",
  };
}

export function appRoutes() {
  return [
    ...["zh", "tw", "en"].flatMap((lang) => routePages().map((page) => routeMeta(lang, page))),
    ...SEO_PAGES.map((sp) => routeMeta(sp.lang, `seo:${sp.kind}/${sp.slug}`)),
    ...["zh", "tw", "en"].flatMap((lang) => [
      routeMeta(lang, "presale"),
      routeMeta(lang, "presale:cases"),
      routeMeta(lang, "presale:pricing"),
      routeMeta(lang, "presale:sample-report"),
    ]),
  ];
}

export function metaForLocation(pathname, hash = "") {
  const route = parseRoute(pathname, hash);
  if (route.view === "not-found") {
    const meta = routeMeta(route.lang, "not-found");
    meta.path = pathname;
    meta.canonical = `${SITE_ORIGIN}${pathname}`;
    return meta;
  }
  let page = "home";
  if (route.view === "presale") page = route.focus && route.focus !== "overview" ? `presale:${route.focus}` : "presale";
  else if (route.view === "trial") page = "trial";
  else if (["integrations","subscribe","leaderboard","checklist","login"].includes(route.view)) page = route.view;
  else if (route.view === "seo") { const sp = seoPage(route.focus, route.lang) || seoPage(route.focus); page = sp ? `seo:${sp.kind}/${sp.slug}` : "not-found"; }
  else if (route.view === "sample") {
    page = route.focus && sampleRecordsV1.some((record) => record.id === route.focus) ? `record:${route.focus}` : route.focus ? "not-found" : "sample";
  }
  return routeMeta(route.lang, page);
}
