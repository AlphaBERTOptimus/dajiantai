import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { en } from "../src/i18n/en.js";
import { zh } from "../src/i18n/zh.js";
import { tw } from "../src/i18n/tw.js";
import { appRoutes, SITE_ORIGIN } from "../src/route-meta.js";

const dist = fileURLToPath(new URL("../dist/", import.meta.url));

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
  html = replaceTag(
    html,
    /(<link rel="alternate" hreflang="zh-CN" href=")[^"]*(")/,
    `$1${escapeAttr(meta.alternates["zh-CN"])}$2`,
    "hreflang zh-CN",
  );
  html = replaceTag(
    html,
    /(<link rel="alternate" hreflang="zh-TW" href=")[^"]*(")/,
    `$1${escapeAttr(meta.alternates["zh-TW"])}$2`,
    "hreflang zh-TW",
  );
  html = replaceTag(
    html,
    /(<link rel="alternate" hreflang="en" href=")[^"]*(")/,
    `$1${escapeAttr(meta.alternates.en)}$2`,
    "hreflang en",
  );
  html = replaceTag(
    html,
    /(<link rel="alternate" hreflang="x-default" href=")[^"]*(")/,
    `$1${escapeAttr(meta.alternates["x-default"])}$2`,
    "hreflang x-default",
  );
  html = replaceTag(
    html,
    /(<p id="noscript-note">)[\s\S]*?(<\/p>)/,
    `$1${escapeText(meta.noscript)}$2`,
    "noscript",
  );
  const pack = meta.lang === "en" ? en : meta.lang === "tw" ? tw : zh;
  const inner =
    meta.page === "home"
      ? `<main><h1>${escapeText(pack["hero.title"])}</h1><p>${escapeText(pack["hero.lede"])}</p><p>${escapeText(pack["hero.boundary"])}</p></main>`
      : `<main><h1>${escapeText(meta.title)}</h1><p>${escapeText(meta.description)}</p></main>`;
  html = replaceTag(html, /<div id="app">[\s\S]*?<\/div>/, `<div id="app">${inner}</div>`, "app shell");
  assertRootAbsoluteAssets(html);
  return html;
}

function stylesheetHref(shell) {
  const href = /<link rel="stylesheet"[^>]*href="([^"]+)"/i.exec(shell)?.[1];
  if (!href || !href.startsWith("/")) throw new Error("built stylesheet href is missing or not root-absolute");
  return href;
}

function notFoundPage(cssHref) {
  return `<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>页面不存在｜答鉴台</title>
    <meta name="description" content="这个地址没有对应页面。返回答鉴台首页。" />
    <meta name="robots" content="noindex" />
    <meta property="og:title" content="页面不存在｜答鉴台" />
    <meta property="og:site_name" content="答鉴台" />
    <meta property="og:description" content="这个地址没有对应页面。返回答鉴台首页。" />
    <meta property="og:type" content="website" />
    <meta name="theme-color" content="#173B32" />
    <link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png" />
    <link rel="icon" href="/brand/dajiantai-icon.svg" type="image/svg+xml" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <link rel="stylesheet" href="${escapeAttr(cssHref)}" />
  </head>
  <body>
    <main class="wrap" style="padding: 72px 0 96px">
      <p class="eyebrow">404</p>
      <h1>这个页面不存在</h1>
      <p>链接可能写错了，或者这个地址还没有页面。</p>
      <p>This page is not on Dajiantai.</p>
      <p class="btn-row">
        <a class="btn btn-gold" href="/">返回首页</a>
        <a class="btn btn-line" href="/tw/">繁體首頁</a>
        <a class="btn btn-line" href="/en/">English home</a>
      </p>
    </main>
  </body>
</html>
`;
}

const shell = await readFile(join(dist, "index.html"), "utf8");
assertRootAbsoluteAssets(shell);
const routes = appRoutes();
for (const route of routes) {
  const rel = route.path === "/" ? "index.html" : `${route.path.slice(1)}index.html`;
  const file = join(dist, rel);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, personalize(shell, route));
}
await writeFile(join(dist, "404.html"), notFoundPage(stylesheetHref(shell)));
const urls = routes.map((route) => `${SITE_ORIGIN}${route.path}`);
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
console.log(`emitted ${routes.length} route shells, dist/404.html, robots.txt, and sitemap.xml`);
