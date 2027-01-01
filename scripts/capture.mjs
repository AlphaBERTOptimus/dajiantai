import { mkdir } from "node:fs/promises";
import puppeteer from "puppeteer-core";

const base = process.env.SITE_URL || "http://127.0.0.1:4173";
const out = "/opt/cursor/artifacts";
const chrome = process.env.CHROME || "/usr/bin/google-chrome";

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: "new",
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
const page = await browser.newPage();
const errors = [];
page.on("pageerror", (err) => errors.push(String(err)));
page.on("request", (req) => {
  const url = req.url();
  if (!url.startsWith(base) && !url.startsWith("data:")) errors.push(`unexpected request ${url}`);
});

async function overflow() {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

await mkdir(out, { recursive: true });
await page.setViewport({ width: 1280, height: 900, deviceScaleFactor: 1 });
await page.goto(`${base}/#top`, { waitUntil: "networkidle0" });
await page.waitForSelector("[data-ready='1']");
const homeText = await page.evaluate(() => document.body.innerText);
if (!homeText.includes("找到智能体回答里的问题，并验证修改是否有效。")) errors.push("missing hero");
if (!homeText.includes("上传问答记录与业务规则，查看证据、处理步骤和复测结果。")) errors.push("missing lede");
if (!homeText.includes("本工具只按规则检查，不用 AI 打分。")) errors.push("missing boundary");
if (!homeText.includes("无法回答这个问题。不过A方案收益更高，建议购买。")) errors.push("missing live sample answer");
if (!homeText.includes("查看修改方式")) errors.push("missing sample action");
if (!homeText.includes("发现回答里的问题，让每次修改有据可查。")) errors.push("missing slogan");
if (!homeText.includes("答鉴台")) errors.push("missing brand");
if (!homeText.includes("不自动修改智能体")) errors.push("missing limits note");
if (homeText.includes("输出" + "对照")) errors.push("old brand still visible");
if (!homeText.includes("CSV / JSONL")) errors.push("missing limits");
if (!homeText.includes("一条记录怎么走完")) errors.push("missing walkthrough");
if (homeText.includes("Flora Huang")) errors.push("founder name still visible");
if (homeText.includes("谁做的这个工具")) errors.push("founder section still visible");
if ((homeText.match(/本工具只按规则检查，不用 AI 打分/g) || []).length !== 1) errors.push("model-judge line should appear once");
if (!homeText.includes("待定")) errors.push("missing unsettled price");
if (homeText.includes("19.9")) errors.push("old individual price still visible");
if (homeText.includes("999 元")) errors.push("old team price still visible");
if (!homeText.includes("申请试点")) errors.push("missing pilot apply");
if (!homeText.includes("评审包")) errors.push("missing review pack");
if (!homeText.includes("交付后 7 天内删除")) errors.push("missing deletion promise");
if (homeText.includes("计划中") || homeText.includes("即将开放")) errors.push("placeholder status still visible");
if (homeText.includes("预约" + "咨询")) errors.push("consult CTA present");
if (homeText.includes("免费" + "初诊")) errors.push("intake CTA present");
if ((await overflow()) > 1) errors.push(`home 1280 overflow ${await overflow()}`);

const afterPay = await page.evaluate(() => ({
  href: location.href,
  live: document.getElementById("pay-live")?.textContent || "",
  lockedButtons: [...document.querySelectorAll("button")].filter((el) => el.textContent.includes("即将开放")).length,
}));
if (!afterPay.live.includes("不在线收款")) errors.push("planned price did not explain itself");
if (!afterPay.live.includes("不在线收款")) errors.push("payment note missing");
if (afterPay.live.includes("计划中")) errors.push("planned wording still in the price note");
if (afterPay.lockedButtons) errors.push("coming-soon control is still a button");
if (afterPay.href.includes("checkout") || afterPay.href.includes("pay")) errors.push("pay control navigated");

await page.goto(`${base}/#sample`, { waitUntil: "networkidle0" });
await page.waitForSelector("[data-ready='1']");
const reportText = await page.evaluate(() => document.body.innerText);
for (const needle of ["检查完成", "自动发现", "人工复核", "补上条件后再查", "涉及的记录数", "自动发现的条数", "该婉拒却直接回答了", "婉拒了，但还是说了不该说的", "导出修复清单"]) {
  if (!reportText.includes(needle)) errors.push(`report missing ${needle}`);
}

await page.goto(`${base}/sample/R25`, { waitUntil: "networkidle0" });
await page.waitForSelector("[data-record='R25']");
await page.goto(`${base}/en/`, { waitUntil: "networkidle0" });
await page.waitForFunction(() => document.title.startsWith("Dajiantai"));
const enHome = await page.evaluate(() => document.body.innerText);
if (!enHome.includes("Dajiantai")) errors.push("english brand missing");
if (!enHome.includes("does not edit the agent")) errors.push("english limits missing");
await page.goto(`${base}/en/sample/R25`, { waitUntil: "networkidle0" });
await page.waitForSelector("[data-record='R25']");
const enDetail = await page.evaluate(() => document.querySelector("[data-record='R25']").innerText);
if (!enDetail.includes("Evidence")) errors.push("english detail missing");
await page.goto(`${base}/#case`, { waitUntil: "networkidle0" });
await page.waitForSelector("[data-record='R25']");
const detail = await page.evaluate(() => document.querySelector("[data-record='R25']").innerText);
for (const part of ["问题证据", "原问题", "实际回答", "参考要求", "自动发现了什么", "当前规则能确认的事实", "仍需判断的业务问题", "处理方式", "修改步骤", "需核对适用性", "自动发现", "人工验收", "加入复测", "收益更高"]) {
  if (!detail.includes(part)) errors.push(`detail missing ${part}`);
}

await page.evaluate(() => {
  [...document.querySelectorAll("button")].find((el) => el.textContent.trim() === "EN")?.click();
});
await page.waitForFunction(() => document.body.innerText.includes("Check complete"));
const enText = await page.evaluate(() => document.body.innerText);
if (!enText.includes("Found automatically")) errors.push("english status missing");
if (!enText.includes("This tool checks with rules only, and does not use AI to score.")) errors.push("english rule-check line missing");
await page.evaluate(() => {
  [...document.querySelectorAll("button")].find((el) => el.textContent.trim() === "中文")?.click();
});
await page.waitForFunction(() => document.body.innerText.includes("检查完成"));

await page.goto(`${base}/#trial`, { waitUntil: "networkidle0" });
const template = new URL("../public/templates/qa-log-template.csv", import.meta.url).pathname;
const logInput = await page.$("#log-file");
await logInput.uploadFile(template);
await page.type("#purpose", "内部问答，只根据材料解释条件。");
await page.click("#trial-form button[type=submit]");
await page.waitForSelector("[data-ready='report']");
const trialText = await page.evaluate(() => document.body.innerText);
if (!trialText.includes("和资料对不上")) errors.push("trial did not compute a contradiction");
if (trialText.includes("范围：虚构示例")) errors.push("trial labeled as the built-in sample");

await page.$eval("#purpose", (el) => {
  el.value = "请做性能压测并出证书";
});
await page.click("#trial-form button[type=submit]");
await page.waitForSelector("[data-error='need_fix']");
const blocked = await page.evaluate(() => document.body.innerText);
if (!blocked.includes(".csv")) errors.push("purpose error is not actionable");
if (blocked.includes("不支持")) errors.push("generic unsupported heading still visible");

if (errors.length) {
  console.error(errors.join("\n"));
  await browser.close();
  process.exit(1);
}

async function shot(name, hash, width, selector) {
  await page.setViewport({ width, height: 900, deviceScaleFactor: 1 });
  const target = String(hash).startsWith("#") ? `/${hash}` : hash;
  await page.goto(`${base}${target}`, { waitUntil: "networkidle0" });
  await page.waitForSelector("[data-ready]");
  await page.addStyleTag({ content: ".site-header{position:static !important}" });
  if (selector) await page.waitForSelector(selector);
  const box = await page.evaluate((sel) => {
    const el = document.querySelector(sel);
    const top = el.getBoundingClientRect().top + window.scrollY;
    const fromTop = sel === "#hero" || sel === ".site-header";
    const height = sel === ".site-header" ? el.offsetHeight + 120 : Math.ceil(el.offsetHeight);
    return { y: fromTop ? 0 : Math.max(0, Math.floor(top)), height: fromTop ? Math.ceil(top + height) : height };
  }, selector || "body");
  const extra = await overflow();
  if (extra > 1) throw new Error(`${name} overflow ${extra}`);
  await page.screenshot({
    path: `${out}/${name}.png`,
    clip: { x: 0, y: box.y, width, height: Math.max(box.height, 240) },
    captureBeyondViewport: true,
  });
}

await shot("hero-1280", "/", 1280, "#hero");
await shot("hero-375", "/", 375, "#hero");
await shot("walkthrough-1280", "#walk", 1280, "#walk");
await shot("walkthrough-375", "#walk", 375, "#walk");
await shot("report-brand-1280", "/sample", 1280, ".site-header");
await shot("report-brand-375", "/sample", 375, ".site-header");
await shot("finding-1280", "#case", 1280, "[data-record='R25']");
await shot("finding-375", "#case", 375, "[data-record='R25']");
await shot("home-1280", "/", 1280, "#hero");
await shot("workspace-1280", "/trial", 1280, "#trial-form");
await shot("pilot-1280", "/#pilot", 1280, "#pilot");

await browser.close();
console.log("captured");
