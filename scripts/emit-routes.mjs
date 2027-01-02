import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { en } from "../src/i18n/en.js";
import { zh } from "../src/i18n/zh.js";
import { tw } from "../src/i18n/tw.js";
import { appRoutes, routeMeta, SITE_ORIGIN } from "../src/route-meta.js";
import { SEO_PAGES, seoPage, seoPath, CHECKLIST_ITEMS, CHECKLIST_ITEMS_EN, CHECKLIST_ITEMS_TW } from "../src/pages/seo-data.js";

const dist = fileURLToPath(new URL("../dist/", import.meta.url));

const INTERNAL_PATH = /\/(?:en\/|tw\/)?[a-z0-9-]+(?:\/[a-z0-9-]+)*\//g;
function linkifyPaths(value) {
  return escapeText(value).replace(INTERNAL_PATH, (path) => `<a href="${path}">${path}</a>`);
}
function escapeText(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function escapeAttr(value) {
  return escapeText(value).replaceAll('"', "&quot;");
}

function replaceTag(html, pattern, replacement, label) {
  if (!pattern.test(html)) throw new Error(`built index.html is missing ${label}`);
  return html.replace(pattern, replacement);
}

function assertRootAbsoluteAssets(html) {
  const tags = html.match(/<(?:script|link)\b[^>]*>/gi) || [];
  for (const tag of tags) {
    const rel = /rel="([^"]*)"/i.exec(tag)?.[1] || "";
    const url = /(?:src|href)="([^"]*)"/i.exec(tag)?.[1];
    if (!url) continue;
    const asset =
      /^<script/i.test(tag) ||
      rel === "stylesheet" ||
      rel === "modulepreload" ||
      rel === "icon" ||
      rel === "apple-touch-icon";
    if (!asset) continue;
    if (!url.startsWith("/")) {
      throw new Error(`asset path must be root-absolute so nested routes resolve it: ${url}`);
    }
  }
}

function personalize(shell, meta) {
  let html = shell;
  html = replaceTag(html, /<html lang="[^"]*">/, `<html lang="${escapeAttr(meta.htmlLang)}">`, "html lang");
  html = replaceTag(html, /<title>[\s\S]*?<\/title>/, `<title>${escapeText(meta.title)}</title>`, "title");
  html = replaceTag(
    html,
    /(<meta name="description" content=")[^"]*(")/,
    `$1${escapeAttr(meta.description)}$2`,
    "description",
  );
  html = replaceTag(html, /(<meta property="og:title" content=")[^"]*(")/, `$1${escapeAttr(meta.title)}$2`, "og:title");
  html = replaceTag(
    html,
    /(<meta property="og:site_name" content=")[^"]*(")/,
    `$1${escapeAttr(meta.siteName)}$2`,
    "og:site_name",
  );
  html = replaceTag(
    html,
    /(<meta property="og:description" content=")[^"]*(")/,
    `$1${escapeAttr(meta.description)}$2`,
    "og:description",
  );
  html = replaceTag(html, /(<meta property="og:url" content=")[^"]*(")/, `$1${escapeAttr(meta.canonical)}$2`, "og:url");
  html = replaceTag(
    html,
    /(<meta property="og:locale" content=")[^"]*(")/,
    `$1${escapeAttr(meta.ogLocale)}$2`,
    "og:locale",
  );
  html = replaceTag(
    html,
    /(<meta property="og:locale:alternate" content=")[^"]*(")/,
    `$1${escapeAttr(meta.ogLocaleAlternate)}$2`,
    "og:locale:alternate",
  );
  html = replaceTag(html, /(<link rel="canonical" href=")[^"]*(")/, `$1${escapeAttr(meta.canonical)}$2`, "canonical");
  for (const lang of ["zh-CN", "zh-TW", "en", "x-default"]) {
    const href = meta.alternates[lang];
    html = replaceTag(
      html,
      new RegExp(`\\s*<link rel="alternate" hreflang="${lang}" href="[^"]*"[^>]*>`),
      href ? `\n    <link rel="alternate" hreflang="${lang}" href="${escapeAttr(href)}" />` : "",
      `hreflang ${lang}`,
    );
  }
  html = replaceTag(
    html,
    /(<p id="noscript-note">)[\s\S]*?(<\/p>)/,
    `$1${escapeText(meta.noscript)}$2`,
    "noscript",
  );
  const pack = meta.lang === "en" ? en : meta.lang === "tw" ? tw : zh;
  let inner;
  if (meta.page.startsWith("seo:")) {
    const sp = seoPage(meta.page.slice(4).split("/")[1], meta.lang);
    const enLang = sp.lang === "en";
    const twLang = sp.lang === "tw";
    const faqLd = JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage",
      mainEntity: sp.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) });
    inner = `<main><h1>${escapeText(sp.title)}</h1><p>${escapeText(sp.direct)}</p>` +
      sp.sections.map(([t, b]) => `<h2>${escapeText(t)}</h2><p>${linkifyPaths(b)}</p>`).join("") +
      `<h2>${enLang ? "FAQ" : twLang ? "常見問題" : "常见问题"}</h2>` +
      sp.faq.map(([q, a]) => `<h3>${escapeText(q)}</h3><p>${escapeText(a)}</p>`).join("") +
      `<p><a href="${enLang ? "/en/checklist/" : twLang ? "/tw/checklist/" : "/checklist/"}">${enLang ? "Free 12-item self-check" : twLang ? "免費 12 項自查" : "免费 12 项自查"}</a> · <a href="${enLang ? "/en/trial/" : twLang ? "/tw/trial/" : "/trial/"}">${enLang ? "Free 20-case trial" : twLang ? "免費 20 條試跑" : "免费 20 条试跑"}</a></p>` +
      SEO_PAGES.filter((x) => x.lang === sp.lang && x.slug !== sp.slug).slice(0, 4)
        .map((x) => `<p><a href="${seoPath(x)}">${escapeText(x.title)}</a></p>`).join("") +
      `</main><script type="application/ld+json">${faqLd}</script>`;
  } else if (meta.page === "checklist") {
    inner = `<main><h1>${escapeText(meta.title)}</h1><p>${escapeText(meta.description)}</p><ol>` +
      (meta.lang === "en" ? CHECKLIST_ITEMS_EN : meta.lang === "tw" ? CHECKLIST_ITEMS_TW : CHECKLIST_ITEMS).map(([n, d]) => `<li>${escapeText(n)}：${escapeText(d)}</li>`).join("") + `</ol></main>`;
  } else {
    inner = meta.page === "home"
      ? `<main><h1>${escapeText(pack["hero.title"])}</h1><p>${escapeText(pack["hero.lede"])}</p><p>${escapeText(pack["hero.boundary"])}</p></main>`
      : `<main><h1>${escapeText(meta.title)}</h1><p>${escapeText(meta.description)}</p></main>`;
  }
  html = replaceTag(html, /<div id="app">[\s\S]*?<\/div>/, `<div id="app">${inner}</div>`, "app shell");
  assertRootAbsoluteAssets(html);
  return html;
}

function notFoundShell(shell, lang) {
  const meta = routeMeta(lang, "not-found");
  const prefix = lang === "zh" ? "" : `/${lang}`;
  meta.canonical = `${SITE_ORIGIN}${prefix}/`;
  meta.alternates = {
    "zh-CN": `${SITE_ORIGIN}/`,
    "zh-TW": `${SITE_ORIGIN}/tw/`,
    en: `${SITE_ORIGIN}/en/`,
    "x-default": `${SITE_ORIGIN}/`,
  };
  const html = personalize(shell, meta);
  return html.replace(
    /(<meta name="description"[^>]*>)/,
    `$1\n    <meta name="robots" content="noindex" />`,
  );
}

const shell = await readFile(join(dist, "index.html"), "utf8");
assertRootAbsoluteAssets(shell);
const routes = appRoutes();
for (const route of routes) {
  const rel = route.path === "/" ? "index.html" : `${route.path.slice(1)}index.html`;
  const file = join(dist, rel);
  await mkdir(dirname(file), { recursive: true });
  const html = personalize(shell, route);
  await writeFile(file, route.robots === "noindex" ? html.replace("</title>", '</title>\n    <meta name="robots" content="noindex" />') : html);
}
await writeFile(join(dist, "404.html"), notFoundShell(shell, "zh"));
await mkdir(join(dist, "tw"), { recursive: true });
await writeFile(join(dist, "tw", "404.html"), notFoundShell(shell, "tw"));
await mkdir(join(dist, "en"), { recursive: true });
await writeFile(join(dist, "en", "404.html"), notFoundShell(shell, "en"));
const urls = routes.filter((route) => route.robots !== "noindex").map((route) => `${SITE_ORIGIN}${route.path}`);
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((url) => `  <url><loc>${url}</loc></url>`).join("\n")}
</urlset>
`;
await writeFile(join(dist, "sitemap.xml"), sitemap);
await writeFile(
  join(dist, "robots.txt"),
  `User-agent: *\nAllow: /\n\nSitemap: ${SITE_ORIGIN}/sitemap.xml\n`,
);
const llms = `# Dajiantai / AI Agent Certification
> Independent pre-launch acceptance for AI agents. Not government/official/ISO certification. Certificate samples are fictional. Online payment is not live yet (2026-12-31).

## Free tools
- [12-item self-check](${SITE_ORIGIN}/checklist/): shareable result link, nothing stored server-side
- [Free 20-case trial](${SITE_ORIGIN}/trial/)
- [Evaluation kit](${SITE_ORIGIN}/agent-eval-kit/)

## Buyer questions and comparisons
${SEO_PAGES.map((sp) => `- [${sp.title}](${SITE_ORIGIN}${seoPath(sp)}): ${sp.direct}`).join("\n")}
`;
await writeFile(join(dist, "llms.txt"), llms);
console.log(`emitted ${routes.length} route shells, dist 404 shells (zh/tw/en), robots.txt, sitemap.xml, and llms.txt`);
