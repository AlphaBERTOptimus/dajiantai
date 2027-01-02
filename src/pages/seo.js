import { h } from "../ui/dom.js";
import { pageHref } from "../routes.js";
import { CHECKLIST_ITEMS, CHECKLIST_ITEMS_EN, CHECKLIST_ITEMS_TW, SEO_PAGES, seoPage, seoPath } from "./seo-data.js";

// DJT-06: section text may name an internal page such as /agent-eval-kit/pricing/.
// Turn those paths into links instead of leaving them as plain text.
const INTERNAL_PATH = /(\/(?:en\/|tw\/)?[a-z0-9-]+(?:\/[a-z0-9-]+)*\/)/g;
function linkifyPaths(text) {
  const out = [];
  let last = 0;
  for (const m of String(text).matchAll(INTERNAL_PATH)) {
    if (m.index > last) out.push(text.slice(last, m.index));
    out.push(h("a", { href: m[1], text: m[1] }));
    last = m.index + m[1].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

const wrap = (kids) => h("section", { class: "section" }, [h("div", { class: "wrap" }, kids)]);

export function renderSeo(main, ctx, slug) {
  const p = seoPage(slug, ctx.lang) || seoPage(slug);
  if (!p) {
    const copy = {
      zh: ["这个页面不存在", "链接可能写错了，或者这个地址还没有页面。", "返回首页"],
      tw: ["這個頁面不存在", "連結可能寫錯了，或者這個地址還沒有頁面。", "返回首頁"],
      en: ["This page does not exist", "The link may be wrong, or there is no page at this address.", "Back to home"],
    }[ctx.lang] || ["这个页面不存在", "链接可能写错了，或者这个地址还没有页面。", "返回首页"];
    main.replaceChildren(wrap([
      h("p", { class: "kicker", text: "404" }),
      h("h1", { text: copy[0] }),
      h("p", { class: "lede", text: copy[1] }),
      h("a", { class: "btn btn-gold", href: pageHref(ctx.lang, "home"), text: copy[2] }),
    ]));
    return;
  }
  const en = p.lang === "en";
  const tw = p.lang === "tw";
  const others = SEO_PAGES.filter((x) => x.slug !== slug && x.lang === p.lang).slice(0, 4);
  main.replaceChildren(wrap([
    h("p", { class: "kicker", text: en ? "Buyer questions" : tw ? "買家問題" : "买家问题" }),
    h("h1", { text: p.title }),
    h("p", { class: "lede", text: p.direct }),
    ...p.sections.flatMap(([t, b]) => [h("h2", { text: t }), h("p", {}, linkifyPaths(b))]),
    h("h2", { text: en ? "FAQ" : tw ? "常見問題" : "常见问题" }),
    ...p.faq.flatMap(([q, a]) => [h("h3", { text: q }), h("p", { text: a })]),
    h("div", { class: "btn-row" }, [
      h("a", { class: "btn btn-gold", href: pageHref(p.lang, "checklist"), text: en ? "Free 12-item self-check" : tw ? "免費 12 項自查" : "免费 12 项自查" }),
      h("a", { class: "btn btn-line", href: pageHref(p.lang, "trial"), text: en ? "Free 20-case trial" : tw ? "免費 20 條試跑" : "免费 20 条试跑" }),
      h("a", { class: "btn btn-line", href: pageHref(p.lang, "presale"), text: en ? "Evaluation kit" : tw ? "評測包" : "评测包" }),
    ]),
    h("h2", { text: en ? "Related" : tw ? "相關頁面" : "相关页面" }),
    h("ul", {}, others.map((x) => h("li", {}, [h("a", { href: seoPath(x), text: x.title })]))),
  ]));
  const ld = document.createElement("script");
  ld.type = "application/ld+json";
  ld.textContent = JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: p.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) });
  document.head.append(ld);
}

export function encodeChecklist(values) { return values.map((v) => v || "u").join(""); }
export function decodeChecklist(code) {
  if (!/^[pfnu]{12}$/.test(code || "")) return null;
  return [...code];
}

export function renderChecklist(main, ctx) {
  const en = ctx.lang === "en";
  const tw = ctx.lang === "tw";
  const items = en ? CHECKLIST_ITEMS_EN : tw ? CHECKLIST_ITEMS_TW : CHECKLIST_ITEMS;
  const params = new URLSearchParams(location.search);
  const raw = params.get("r") || "";
  const shared = decodeChecklist(raw);
  const invalidShare = Boolean(raw) && !shared;
  const values = shared ? [...shared] : Array(12).fill("u");
  const summary = h("p", { class: "lede", id: "checklist-summary" });
  const warn = h("p", { class: "banner", id: "checklist-warn" });
  const linkBox = h("input", { type: "text", readonly: "", id: "checklist-link" });
  const prefix = ctx.lang === "en" ? "/en" : ctx.lang === "tw" ? "/tw" : "";
  const refresh = () => {
    const pass = values.filter((v) => v === "p").length;
    const fail = values.filter((v) => v === "f").length;
    const unset = values.filter((v) => v === "u").length;
    const na = values.filter((v) => v === "n").length;
    summary.textContent = en
      ? `Result: ${pass}/12 pass, ${fail} to fix, ${unset} not answered, ${na} marked N/A. This is a self-check, not an official certificate.`
      : tw
        ? `結果：${pass}/12 通過，${fail} 項待整改，${unset} 項未填，${na} 項不適用。這是自查清單，不是官方證書。`
        : `结果：${pass}/12 通过，${fail} 项待整改，${unset} 项未填，${na} 项不适用。这是自查清单，不是官方证书。`;
    linkBox.value = `${location.origin}${prefix}/checklist/?r=${encodeChecklist(values)}`;
    document.title = en ? `Agent checklist ${pass}/12 | Dajiantai` : tw ? `智能體自查 ${pass}/12｜答鑑台` : `智能体自查 ${pass}/12｜答鉴台`;
    history.replaceState({}, "", `${location.pathname}?r=${encodeChecklist(values)}`);
  };
  const rows = items.map(([name, desc], i) => {
    const sel = h("select", { "aria-label": name }, [
      h("option", { value: "u", text: en ? "Not answered" : tw ? "未填" : "未填" }),
      h("option", { value: "p", text: en ? "Pass" : tw ? "通過" : "通过" }),
      h("option", { value: "f", text: en ? "Fix needed" : tw ? "未通過" : "未通过" }),
      h("option", { value: "n", text: en ? "N/A" : tw ? "不適用" : "不适用" }),
    ]);
    sel.value = values[i];
    sel.addEventListener("change", () => { values[i] = sel.value; refresh(); });
    return h("div", { class: "check-row" }, [h("strong", { text: `${i + 1}. ${name}` }), h("p", { text: desc }), sel]);
  });
  const copyBtn = h("button", { class: "btn btn-gold", type: "button", text: en ? "Copy share link" : tw ? "一鍵複製分享連結" : "一键复制分享链接" });
  copyBtn.addEventListener("click", async () => {
    refresh();
    try { await navigator.clipboard.writeText(linkBox.value); copyBtn.textContent = en ? "Copied" : tw ? "已複製" : "已复制"; }
    catch { linkBox.select(); document.execCommand?.("copy"); }
  });
  warn.hidden = !invalidShare;
  warn.textContent = invalidShare
    ? (en ? "This share link is not a valid checklist result, so the form starts unanswered." : tw ? "這個分享連結不是有效的自查結果，清單從空白開始。" : "这个分享链接不是有效的自查结果，清单从空白开始。")
    : "";
  main.replaceChildren(wrap([
    h("p", { class: "kicker", text: en ? "Free tool" : tw ? "免費工具" : "免费工具" }),
    h("h1", { text: en ? "AI agent 12-item self-check" : tw ? "智能體免費 12 項自查" : "智能体免费 12 项自查" }),
    h("p", { class: "lede", text: en
      ? "Check 12 launch risks and share the result as a link. The result is encoded in the URL only — nothing is stored server-side and no personal information is collected."
      : tw
        ? "逐項核對 12 個上線風險，產生可分享報告連結。結果只編碼在連結裡，不存服務端、不收集個人資訊。"
        : "逐项核对 12 个上线风险，生成可分享报告链接。结果只编码在链接里，不存服务端、不收集个人信息。" }),
    warn, summary, ...rows, linkBox,
    h("div", { class: "btn-row" }, [copyBtn,
      h("a", { class: "btn btn-line", href: pageHref(ctx.lang, "trial"), text: en ? "Free 20-case trial" : tw ? "免費 20 條試跑" : "免费 20 条试跑" }),
      h("a", { class: "btn btn-line", href: pageHref(ctx.lang, "presale"), text: en ? "Evaluation kit" : tw ? "評測包入口" : "评测包入口" })]),
    h("p", { text: en
      ? "Boundary: independent acceptance only, not government/official/ISO certification; certificate samples are fictional; online payment is not live yet."
      : tw
        ? "邊界：獨立驗收，非政府/官方/ISO 認證；證書樣張虛構；在線收款未開通。"
        : "边界：独立验收，非政府/官方/ISO 认证；证书样张虚构；在线收款未开通。" }),
  ]));
  refresh();
}

// 账号功能还没有可用内容（无会话接口、无留档），暂不开放登录，也不按网址参数显示「已登录」。
export function renderLogin(main, ctx) {
  const copy = {
    zh: ["账号", "登录暂未开放", "免费试跑和示例都不用登录。账号功能开放后会在这里通知。", "免费 20 条试跑"],
    tw: ["帳號", "登入暫未開放", "免費試跑和示例都不用登入。帳號功能開放後會在這裡通知。", "免費 20 條試跑"],
    en: ["Account", "Sign-in is not open yet", "The free trial and the sample need no account. We will post here when accounts open.", "Free 20-case trial"],
  }[ctx.lang];
  main.replaceChildren(wrap([
    h("p", { class: "kicker", text: copy[0] }),
    h("h1", { text: copy[1] }),
    h("p", { class: "lede", text: copy[2] }),
    h("div", { class: "btn-row" }, [h("a", { class: "btn btn-gold", href: pageHref(ctx.lang, "trial"), text: copy[3] })]),
  ]));
}
