import { BRAND } from "./brand.js";
import { sampleRecordsV1 } from "./products/qa-eval/sample.js";
import { pageHref, parseRoute } from "./routes.js";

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
  return ["home", "sample", "trial", ...sampleRecordsV1.map((record) => `record:${record.id}`)];
}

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
  } else if (page === "presale") {
    title = PRESALE_META[lang].title;
    description = PRESALE_META[lang].description;
  } else if (page.startsWith("presale:")) {
    const sub = PRESALE_SUB_META[lang][page.slice(8)] || PRESALE_META[lang];
    title = sub.title;
    description = sub.description;
  } else if (page === "not-found") {
    title = text.notFoundTitle;
    description = text.notFoundDescription;
  } else if (page.startsWith("record:")) {
    const id = page.slice("record:".length);
    title = text.recordTitle(id);
    description = text.recordDescription(id);
  }
  const zhPath = pageHref("zh", page);
  const enPath = pageHref("en", page);
  return {
    lang,
    page,
    path,
    htmlLang: text.htmlLang,
    title,
    description,
    siteName: BRAND.name[lang] || BRAND.name.zh,
    canonical: `${SITE_ORIGIN}${path}`,
    alternates: {
      "zh-CN": `${SITE_ORIGIN}${zhPath}`,
      en: `${SITE_ORIGIN}${enPath}`,
      "x-default": `${SITE_ORIGIN}${zhPath}`,
    },
    ogLocale: text.locale,
    ogLocaleAlternate: lang === "en" ? copy.zh.locale : copy.en.locale,
    noscript: text.noscript,
    robots: page === "not-found" ? "noindex" : "index, follow",
  };
}

export function appRoutes() {
  return [
    ...["zh", "en"].flatMap((lang) => routePages().map((page) => routeMeta(lang, page))),
    ...["zh", "en"].flatMap((lang) => [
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
  else if (route.view === "sample") page = route.focus ? `record:${route.focus}` : "sample";
  return routeMeta(route.lang, page);
}
