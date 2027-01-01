import { BRAND } from "./brand.js";
import { runSamplePair } from "./products/qa-eval/run.js";
import { translate } from "./products/qa-eval/present.js";
import { renderHome } from "./pages/home.js";
import { renderPresale } from "./pages/presale.js";
import { renderWorkspace } from "./pages/workspace.js";
import { renderExtra } from "./pages/extra.js";
import { renderSeo, renderChecklist, renderLogin } from "./pages/seo.js";
import { seoCounterpart, seoPage, seoPath } from "./pages/seo-data.js";
import { sampleRecordsV1 } from "./products/qa-eval/sample.js";
import { metaForLocation } from "./route-meta.js";
import { pageHref, parseRoute, switchLangPath } from "./routes.js";
import { h } from "./ui/dom.js";

function brandIcon() {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "brand-icon");
  svg.setAttribute("viewBox", "0 0 128 128");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = `<rect width="128" height="128" rx="30" fill="#161D26"/><path d="M37 36H80A10 10 0 0 1 90 46V75A10 10 0 0 1 80 85H60L43 98V85H37A10 10 0 0 1 27 75V46A10 10 0 0 1 37 36Z" stroke="#DDE6EE" stroke-width="4.5" stroke-linejoin="round"/><path d="M42 53H74M42 66H62" stroke="#DDE6EE" stroke-width="4.5" stroke-linecap="round"/><path d="M78 23H102V47" stroke="#E2AA52" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
  return svg;
}

const sampleByLang = { zh: runSamplePair("zh"), en: runSamplePair("en"), tw: runSamplePair("tw") };
const state = {
  lang: "zh",
  trial: { a: null, b: null, error: null, purpose: "", rules: "" },
};

function currentRoute() {
  return parseRoute(location.pathname, location.hash);
}

function setMeta(attr, key, content) {
  let node = document.querySelector(`meta[${attr}="${key}"]`);
  if (!node) {
    node = document.createElement("meta");
    node.setAttribute(attr, key);
    document.head.append(node);
  }
  node.setAttribute("content", content);
}

function setAlternate(hreflang, href) {
  let node = document.querySelector(`link[rel="alternate"][hreflang="${hreflang}"]`);
  if (!node) {
    node = document.createElement("link");
    node.rel = "alternate";
    node.hreflang = hreflang;
    document.head.append(node);
  }
  node.setAttribute("href", href);
}

function applyRouteHead(pathname, hash) {
  const meta = metaForLocation(pathname, hash);
  document.title = meta.title;
  document.documentElement.lang = meta.htmlLang;
  setMeta("name", "description", meta.description);
  setMeta("name", "robots", meta.robots || "index, follow");
  setMeta("property", "og:title", meta.title);
  setMeta("property", "og:site_name", meta.siteName);
  setMeta("property", "og:description", meta.description);
  setMeta("property", "og:url", meta.canonical);
  setMeta("property", "og:locale", meta.ogLocale);
  setMeta("property", "og:locale:alternate", meta.ogLocaleAlternate);
  let canonical = document.querySelector('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement("link");
    canonical.rel = "canonical";
    document.head.append(canonical);
  }
  canonical.setAttribute("href", meta.canonical);
  for (const node of document.querySelectorAll('link[rel="alternate"][hreflang]')) {
    if (!meta.alternates[node.getAttribute("hreflang")]) node.remove();
  }
  for (const [hreflang, href] of Object.entries(meta.alternates)) setAlternate(hreflang, href);
}

function render() {
  let route = currentRoute();
  const article = route.view === "seo" ? seoPage(route.focus, route.lang) || seoPage(route.focus) : null;
  if (article && article.lang !== route.lang) {
    // 旧的错语言链接（如 /en/q/中文文章/）转到对应译文，没有译文就回原文。
    history.replaceState({}, "", seoPath(seoCounterpart(route.focus, route.lang) || article));
    route = currentRoute();
  }
  if (route.view === "sample" && route.focus && !sampleRecordsV1.some((record) => record.id === route.focus)) {
    route = { ...route, view: "not-found", focus: "" };
  }
  state.lang = route.lang;
  const t = translate(state.lang);
  applyRouteHead(location.pathname, location.hash);

  const navLink = (page, label) =>
    h("a", {
      href: pageHref(state.lang, page),
      class: route.view === page ? "is-on" : "",
      "aria-current": route.view === page ? "page" : null,
      text: label,
    });
  const nav = h("nav", { id: "site-nav", class: "nav-links" }, [
    navLink("sample", t("nav.sample")),
    navLink("trial", t("nav.trial")),
    h("a", { href: pageHref(state.lang, "#method"), text: t("nav.method") }),
    h("a", { href: pageHref(state.lang, "#pricing"), text: t("nav.pricing") }),
    navLink("integrations", state.lang === "en" ? "Integrations" : state.lang === "tw" ? "平台接入" : "平台接入"),
    navLink("subscribe", state.lang === "en" ? "Subscribe" : state.lang === "tw" ? "訂閱" : "订阅"),
    navLink("leaderboard", state.lang === "en" ? "Leaderboard" : state.lang === "tw" ? "榜單" : "榜单"),
    navLink("checklist", state.lang === "en" ? "Checklist" : state.lang === "tw" ? "免費自查" : "免费自查"),
    h("a", {
      href: pageHref(state.lang, "presale"),
      class: route.view === "presale" ? "is-on" : "",
      "aria-current": route.view === "presale" ? "page" : null,
      text: state.lang === "en" ? "Eval Kit" : state.lang === "tw" ? "評測包" : "评测包",
    }),
  ]);
  const menuButton = h("button", {
    class: "nav-toggle",
    type: "button",
    "aria-expanded": "false",
    "aria-controls": "site-nav",
    "aria-label": t("nav.menuOpen"),
  });
  menuButton.append(h("span", { class: "nav-toggle-bars", "aria-hidden": "true" }));
  menuButton.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    menuButton.setAttribute("aria-expanded", open ? "true" : "false");
    menuButton.setAttribute("aria-label", t(open ? "nav.menuClose" : "nav.menuOpen"));
  });
  nav.addEventListener("click", () => {
    nav.classList.remove("is-open");
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.setAttribute("aria-label", t("nav.menuOpen"));
  });

  const langBox = h("div", { class: "lang", role: "group", "aria-label": t("a11y.lang") }, [
    h("button", {
      type: "button",
      text: "简体",
      "aria-pressed": state.lang === "zh" ? "true" : "false",
      onclick: () => setLang("zh"),
    }),
    h("button", {
      type: "button",
      text: "繁體",
      "aria-pressed": state.lang === "tw" ? "true" : "false",
      onclick: () => setLang("tw"),
    }),
    h("button", {
      type: "button",
      text: "EN",
      "aria-pressed": state.lang === "en" ? "true" : "false",
      onclick: () => setLang("en"),
    }),
  ]);

  const header = h("header", { class: "site-header" }, [
    h("div", { class: "wrap header-inner" }, [
      h("a", { class: "brand", href: pageHref(state.lang, "home") }, [
        brandIcon(),
        h("span", { class: "brand-name", text: BRAND.name[state.lang] }),
      ]),
      menuButton,
      nav,
      langBox,
    ]),
  ]);

  const main = h("main", { id: "main" });
  const footer = h("footer", { class: "site-footer" }, [
    h("div", { class: "wrap footer-grid" }, [
      h("div", {}, [h("p", { class: "founder-name", text: BRAND.name[state.lang] }), h("p", { text: t("footer.bounds") }), h("p", { text: t("footer.legal") })]),
      h("div", {}, [
        h("p", { text: t("footer.privacy") }),
        h("p", {}, [
          h("a", { href: pageHref(state.lang, "#trust"), text: t("trust.title") }),
          document.createTextNode(" · "),
          h("a", { href: pageHref(state.lang, "#pricing"), text: t("nav.pricing") }),
          document.createTextNode(" · "),
          h("a", { href: pageHref(state.lang, "#top"), text: t("footer.top") }),
        ]),
      ]),
    ]),
  ]);

  const app = document.getElementById("app");
  app.replaceChildren(
    h("a", { class: "skip", href: "#main", text: t("a11y.skip") }),
    header,
    main,
    footer,
  );

  const ctx = { lang: state.lang, sample: sampleByLang[state.lang], trial: state.trial, focus: route.focus, board: state.board };
  if (!state.board) state.board = { filter: "issues", openGroups: new Set(), openRecord: "", retest: new Set(), lastFocus: "" };
  ctx.board = state.board;
  if (route.view === "seo") renderSeo(main, ctx, route.focus);
  else if (route.view === "checklist") renderChecklist(main, ctx);
  else if (route.view === "login") renderLogin(main, ctx);
  else if (["integrations","subscribe","leaderboard"].includes(route.view)) renderExtra(main, ctx, route.view);
  else if (route.view === "presale") renderPresale(main, ctx);
  else if (route.view === "home") renderHome(main, ctx);
  else if (route.view === "not-found") {
    main.replaceChildren(
      h("section", { class: "section" }, [
        h("div", { class: "wrap" }, [
          h("p", { class: "kicker", text: "404" }),
          h("h1", { text: t("notFound.title") }),
          h("p", { class: "lede", text: t("notFound.body") }),
          h("div", { class: "btn-row" }, [
            h("a", { class: "btn btn-gold", href: pageHref(state.lang, "home"), text: t("notFound.home") }),
            h("a", { class: "btn btn-line", href: pageHref(state.lang, "presale"), text: t("notFound.kit") }),
          ]),
        ]),
      ]),
    );
  } else renderWorkspace(main, ctx, route.view);

  if (route.view === "home") {
    const id = location.hash.replace("#", "");
    if (id && id !== "top" && !id.includes("/")) document.getElementById(id)?.scrollIntoView();
  }
}

function setLang(lang) {
  const route = currentRoute();
  const search = location.search || "";
  let next = `${switchLangPath(location.pathname, lang)}${search}${location.hash}`;
  if (route.view === "seo") {
    const match = seoCounterpart(route.focus, lang);
    next = match ? `${seoPath(match)}${search}` : `${pageHref(lang, "home")}${search}`;
  }
  history.pushState({}, "", next);
  render();
}

// 来源聚合信标：只报 UTM、referrer 主机名与落地页路径，不报 IP/指纹/个人信息；每会话一次。
try {
  if (!sessionStorage.getItem("djt-src")) {
    sessionStorage.setItem("djt-src", "1");
    const q = new URLSearchParams(location.search);
    fetch("https://dajiantai-api.onrender.com/v1/source-hit", {
      method: "POST", headers: { "Content-Type": "application/json" }, keepalive: true,
      body: JSON.stringify({ utm_source: q.get("utm_source") || "", utm_medium: q.get("utm_medium") || "",
        utm_campaign: q.get("utm_campaign") || "", referrer: document.referrer || "", landing: location.pathname }),
    }).catch(() => {});
  }
} catch { /* storage optional */ }
// 结果不保存，离开或刷新前提醒一次；点邮件链接不算离开。
let openingMail = false;
document.addEventListener("click", (event) => {
  if (!event.target.closest?.('a[href^="mailto:"]')) return;
  openingMail = true;
  setTimeout(() => { openingMail = false; }, 1000);
});
window.addEventListener("beforeunload", (event) => {
  if (!openingMail && (state.trial.a || state.trial.connected)) event.preventDefault();
});
window.addEventListener("hashchange", render);
window.addEventListener("popstate", render);
render();
