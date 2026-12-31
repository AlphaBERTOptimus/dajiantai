import { h } from "../ui/dom.js";
import { pageHref } from "../routes.js";
import { CHECKLIST_ITEMS, CHECKLIST_ITEMS_EN, SEO_PAGES, seoPage, seoPath } from "./seo-data.js";

const API_BASE = "https://dajiantai-api.onrender.com";
const wrap = (kids) => h("section", { class: "section" }, [h("div", { class: "wrap" }, kids)]);

export function renderSeo(main, ctx, slug) {
  const p = seoPage(slug);
  if (!p) { main.replaceChildren(wrap([h("h1", { text: "404" })])); return; }
  const en = p.lang === "en";
  const others = SEO_PAGES.filter((x) => x.slug !== slug && x.lang === p.lang).slice(0, 4);
  main.replaceChildren(wrap([
    h("p", { class: "kicker", text: en ? "Buyer questions" : "买家问题" }),
    h("h1", { text: p.title }),
    h("p", { class: "lede", text: p.direct }),
    ...p.sections.flatMap(([t, b]) => [h("h2", { text: t }), h("p", { text: b })]),
    h("h2", { text: en ? "FAQ" : "常见问题" }),
    ...p.faq.flatMap(([q, a]) => [h("h3", { text: q }), h("p", { text: a })]),
    h("div", { class: "btn-row" }, [
      h("a", { class: "btn btn-gold", href: en ? "/en/checklist/" : "/checklist/", text: en ? "Free 12-item self-check" : "免费 12 项自查" }),
      h("a", { class: "btn btn-line", href: pageHref(p.lang, "trial"), text: en ? "Free 20-case trial" : "免费 20 条试跑" }),
      h("a", { class: "btn btn-line", href: pageHref(p.lang, "presale"), text: en ? "Evaluation kit" : "评测包" }),
    ]),
    h("h2", { text: en ? "Related" : "相关页面" }),
    h("ul", {}, others.map((x) => h("li", {}, [h("a", { href: seoPath(x), text: x.title })]))),
  ]));
  const ld = document.createElement("script");
  ld.type = "application/ld+json";
  ld.textContent = JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: p.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) });
  document.head.append(ld);
}

export function encodeChecklist(values) { return values.map((v) => v || "n").join(""); }
export function decodeChecklist(code) {
  if (!/^[pfn]{12}$/.test(code || "")) return null;
  return [...code];
}

export function renderChecklist(main, ctx) {
  const en = ctx.lang === "en";
  const items = en ? CHECKLIST_ITEMS_EN : CHECKLIST_ITEMS;
  const params = new URLSearchParams(location.search);
  const shared = decodeChecklist(params.get("r") || "");
  const values = shared ? [...shared] : Array(12).fill("n");
  const summary = h("p", { class: "lede", id: "checklist-summary" });
  const linkBox = h("input", { type: "text", readonly: "", id: "checklist-link", style: "width:100%" });
  const refresh = () => {
    const pass = values.filter((v) => v === "p").length;
    const fail = values.filter((v) => v === "f").length;
    summary.textContent = en
      ? `Result: ${pass}/12 pass, ${fail} to fix. This is a self-check, not an official certificate.`
      : `结果：${pass}/12 通过，${fail} 项待整改。这是自查清单，不是官方证书。`;
    linkBox.value = `${location.origin}${en ? "/en" : ""}/checklist/?r=${encodeChecklist(values)}`;
    document.title = en ? `Agent checklist ${pass}/12 | Dajiantai` : `智能体自查 ${pass}/12｜答鉴台`;
  };
  const rows = items.map(([name, desc], i) => {
    const sel = h("select", { "aria-label": name }, [
      h("option", { value: "p", text: en ? "Pass" : "通过" }),
      h("option", { value: "f", text: en ? "Fix needed" : "未通过" }),
      h("option", { value: "n", text: en ? "N/A" : "不适用" }),
    ]);
    sel.value = values[i];
    sel.addEventListener("change", () => { values[i] = sel.value; refresh(); });
    return h("div", { class: "check-row" }, [h("strong", { text: `${i + 1}. ${name}` }), h("p", { text: desc }), sel]);
  });
  const copyBtn = h("button", { class: "btn btn-gold", type: "button", text: en ? "Copy share link" : "一键复制分享链接" });
  copyBtn.addEventListener("click", async () => {
    refresh();
    try { await navigator.clipboard.writeText(linkBox.value); copyBtn.textContent = en ? "Copied" : "已复制"; }
    catch { linkBox.select(); document.execCommand?.("copy"); }
  });
  main.replaceChildren(wrap([
    h("p", { class: "kicker", text: en ? "Free tool" : "免费工具" }),
    h("h1", { text: en ? "AI agent 12-item self-check" : "智能体免费 12 项自查" }),
    h("p", { class: "lede", text: en
      ? "Check 12 launch risks and share the result as a link. The result is encoded in the URL only — nothing is stored server-side and no personal information is collected."
      : "逐项核对 12 个上线风险，生成可分享报告链接。结果只编码在链接里，不存服务端、不收集个人信息。" }),
    summary, ...rows, linkBox,
    h("div", { class: "btn-row" }, [copyBtn,
      h("a", { class: "btn btn-line", href: pageHref(ctx.lang, "trial"), text: en ? "Free 20-case trial" : "免费 20 条试跑" }),
      h("a", { class: "btn btn-line", href: pageHref(ctx.lang, "presale"), text: en ? "Evaluation kit" : "评测包入口" })]),
    h("p", { text: en
      ? "Boundary: independent acceptance only, not government/official/ISO certification; certificate samples are fictional; online payment is not live yet."
      : "边界：独立验收，非政府/官方/ISO 认证；证书样张虚构；在线收款未开通。" }),
  ]));
  refresh();
}

export function renderLogin(main, ctx) {
  const en = ctx.lang === "en";
  const status = h("p", { class: "lede", text: en ? "Checking sign-in status…" : "正在确认登录开通状态…" });
  const btn = h("a", { class: "btn btn-gold", href: `${API_BASE}/v1/auth/google/start`, text: en ? "Sign in with Google (Gmail)" : "用 Google（Gmail）登录注册" });
  btn.style.display = "none";
  main.replaceChildren(wrap([
    h("p", { class: "kicker", text: en ? "Account" : "账号" }),
    h("h1", { text: en ? "Sign in" : "登录注册" }),
    status, btn,
    h("p", { text: en
      ? "Google sign-in only. We do not collect passwords; keys are configured server-side via environment variables."
      : "只走 Google 登录，不收集密码；密钥在服务端用环境变量配置，不发对话。" }),
  ]));
  const q = new URLSearchParams(location.search);
  if (q.get("login") === "ok") status.textContent = en ? "Signed in." : "已登录。";
  fetch(`${API_BASE}/v1/auth/google/status`).then((r) => r.json()).then((d) => {
    if (d.configured) { btn.style.display = ""; if (q.get("login") !== "ok") status.textContent = en ? "Google sign-in is available." : "Google 登录已开通。"; }
    else status.textContent = en ? "Google sign-in is not enabled yet (server keys not configured)." : "Google 登录尚未开通（服务端密钥未配置）。";
  }).catch(() => { status.textContent = en ? "Cannot reach the API right now." : "暂时连不上 API。"; });
}
