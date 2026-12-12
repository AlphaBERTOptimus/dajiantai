import { runSamplePair } from "./products/qa-eval/run.js";
import { translate } from "./products/qa-eval/present.js";
import { renderHome } from "./pages/home.js";
import { renderWorkspace } from "./pages/workspace.js";
import { h } from "./ui/dom.js";

const sample = runSamplePair();
const state = {
  lang: "zh",
  trial: { a: null, b: null, error: null, purpose: "", rules: "" },
};

function viewFromHash() {
  const hash = location.hash;
  if (hash === "#case" || hash.startsWith("#sample/")) {
    const focus = hash.startsWith("#sample/") ? decodeURIComponent(hash.slice("#sample/".length)) : "R25";
    return { view: "sample", focus };
  }
  if (hash === "#sample" || hash === "#/sample" || hash === "#sop" || hash === "#/sop") return { view: "sample", focus: hash === "#sop" || hash === "#/sop" ? "R25" : "" };
  if (hash === "#trial" || hash === "#/trial") return { view: "trial", focus: "" };
  return { view: "home", focus: "" };
}

function render() {
  const t = translate(state.lang);
  document.title = t("meta.title");
  document.documentElement.lang = state.lang === "en" ? "en" : "zh-CN";
  const description = document.querySelector('meta[name="description"]');
  if (description) description.setAttribute("content", t("meta.description"));

  const nav = h("nav", { id: "site-nav", class: "nav-links" }, [
    h("a", { href: "#sample", text: t("nav.sample") }),
    h("a", { href: "#trial", text: t("nav.trial") }),
    h("a", { href: "#method", text: t("nav.method") }),
    h("a", { href: "#pricing", text: t("nav.pricing") }),
    h("a", { href: "#bounds", text: t("nav.bounds") }),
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
      text: "中文",
      "aria-pressed": state.lang === "zh" ? "true" : "false",
      onclick: () => setLang("zh"),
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
      h("a", { class: "brand", href: "#top" }, [
        h("span", { class: "mark", text: "对" }),
        h("span", { class: "brand-text" }, [
          h("strong", { text: t("brand") }),
          h("small", { text: "Flora Huang" }),
        ]),
      ]),
      menuButton,
      nav,
      langBox,
    ]),
  ]);

  const main = h("main", { id: "main" });
  const footer = h("footer", { class: "site-footer" }, [
    h("div", { class: "wrap footer-grid" }, [
      h("div", {}, [
        h("p", { class: "founder-name", text: "Flora Huang" }),
        h("p", { text: t("founder.bio") }),
        h("p", { text: t("founder.note") }),
      ]),
      h("div", {}, [
        h("p", { text: t("footer.legal") }),
        h("p", { text: t("footer.privacy") }),
        h("a", { href: "#top", text: t("footer.top") }),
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

  const route = viewFromHash();
  const ctx = { lang: state.lang, sample, trial: state.trial, focus: route.focus, board: state.board };
  if (!state.board) state.board = { filter: "issues", openGroups: new Set(), openRecord: "", retest: new Set(), lastFocus: "" };
  ctx.board = state.board;
  if (route.view === "home") renderHome(main, ctx);
  else renderWorkspace(main, ctx, route.view);

  if (route.view === "home") {
    const id = location.hash.replace("#", "");
    if (id && id !== "top" && !id.includes("/")) document.getElementById(id)?.scrollIntoView();
  }
}

function setLang(lang) {
  state.lang = lang;
  try {
    localStorage.setItem("flora-output-lang", lang);
  } catch {
    /* language preference only */
  }
  render();
}

try {
  if (localStorage.getItem("flora-output-lang") === "en") state.lang = "en";
} catch {
  /* ignore */
}

window.addEventListener("hashchange", render);
render();
