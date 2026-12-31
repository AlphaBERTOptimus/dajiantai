export function pageHref(lang, page) {
  const prefix = lang === "en" ? "/en" : lang === "tw" ? "/tw" : "";
  if (page === "home") return prefix ? `${prefix}/` : "/";
  if (page === "sample") return `${prefix}/sample/`;
  if (page === "trial") return `${prefix}/trial/`;
  if (["integrations","subscribe","leaderboard","checklist","login"].includes(page)) return `${prefix}/${page}/`;
  if (page.startsWith("seo:")) return `${prefix}/${page.slice(4)}/`;
  if (page === "presale") return `${prefix}/agent-eval-kit/`;
  if (page.startsWith("presale:")) return `${prefix}/agent-eval-kit/${page.slice(8)}/`;
  if (page.startsWith("record:")) return `${prefix}/sample/${encodeURIComponent(page.slice(7))}/`;
  if (page.startsWith("#")) return `${prefix}/${page}`;
  return `${prefix}${page.startsWith("/") ? page : `/${page}`}`;
}

export function parseRoute(pathname = "/", hash = "") {
  let path = String(pathname || "/").replace(/\/index\.html$/, "") || "/";
  let lang = "zh";
  if (path === "/en" || path.startsWith("/en/")) {
    lang = "en";
    path = path.slice(3) || "/";
  } else if (path === "/tw" || path.startsWith("/tw/")) {
    lang = "tw";
    path = path.slice(3) || "/";
  }
  if (path.length > 1 && path.endsWith("/")) path = path.slice(0, -1);
  if (!path.startsWith("/")) path = `/${path}`;

  if (hash === "#case" || hash.startsWith("#sample/")) {
    const focus = hash.startsWith("#sample/") ? decodeURIComponent(hash.slice("#sample/".length)) : "R25";
    return { lang, view: "sample", focus };
  }
  if (hash === "#sample" || hash === "#/sample" || hash === "#sop" || hash === "#/sop") {
    return { lang, view: "sample", focus: hash === "#sop" || hash === "#/sop" ? "R25" : "" };
  }
  if (hash === "#trial" || hash === "#/trial") return { lang, view: "trial", focus: "" };

  if (path === "/sample" || path.startsWith("/sample/")) {
    const focus = path === "/sample" ? "" : decodeURIComponent(path.slice("/sample/".length));
    return { lang, view: "sample", focus };
  }
  if (path === "/trial") return { lang, view: "trial", focus: "" };
  if (["/integrations","/subscribe","/leaderboard","/checklist","/login"].includes(path)) return { lang, view: path.slice(1), focus: "" };
  if (path.startsWith("/q/") || path.startsWith("/compare/")) return { lang, view: "seo", focus: path.split("/")[2] || "" };
  if (path === "/agent-eval-kit") return { lang, view: "presale", focus: "overview" };
  if (path.startsWith("/agent-eval-kit/")) {
    const sub = path.slice("/agent-eval-kit/".length);
    if (["cases", "pricing", "sample-report"].includes(sub)) return { lang, view: "presale", focus: sub };
  }
  if (path === "/") return { lang, view: "home", focus: "" };
  return { lang, view: "not-found", focus: "" };
}

export function switchLangPath(pathname, lang) {
  let path = String(pathname || "/").replace(/^\/(en|tw)(?=\/|$)/, "") || "/";
  if (path.length > 1 && path.endsWith("/")) path = path.slice(0, -1);
  if (!path) path = "/";
  const prefix = lang === "en" ? "/en" : lang === "tw" ? "/tw" : "";
  if (!prefix) return path === "/" ? "/" : `${path}/`;
  return path === "/" ? `${prefix}/` : `${prefix}${path}/`;
}
