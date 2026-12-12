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
if (!homeText.includes("先跑一遍输出，再自己改。")) errors.push("missing hero");
if (!homeText.includes("Flora Huang")) errors.push("missing founder name");
if (!homeText.includes("某国有大行 AI 产品经理，前程序员，主导过服务约 5 万用户的大模型财富助手")) errors.push("missing bio");
if (!homeText.includes("模型评判未启用")) errors.push("missing model-judge state");
if (!homeText.includes("待定")) errors.push("missing price placeholder");
if (!homeText.includes("即将开放")) errors.push("missing locked button");
if (homeText.includes("预约" + "咨询")) errors.push("consult CTA present");
if ((await overflow()) > 1) errors.push(`home 1280 overflow ${await overflow()}`);

await page.evaluate(() => {
  [...document.querySelectorAll("button")].find((el) => el.textContent.includes("即将开放"))?.click();
});
const afterPay = await page.evaluate(() => ({
  href: location.href,
  live: document.getElementById("pay-live")?.textContent || "",
}));
if (!afterPay.live.includes("即将开放")) errors.push("pay button did not explain itself");
if (afterPay.href.includes("checkout") || afterPay.href.includes("pay")) errors.push("pay button navigated");

await page.click("a[href='#sample']");
await page.waitForSelector("[data-ready='report']");
const reportText = await page.evaluate(() => document.body.innerText);
for (const needle of ["虚构示例", "已验证发现", "推测性建议", "待验证", "模型评判：本版本未启用", "R04", "R05"]) {
  if (!reportText.includes(needle)) errors.push(`report missing ${needle}`);
}
const reportAll = await page.evaluate(() => document.body.textContent);
if (!reportAll.includes("90") || !reportAll.includes("30")) errors.push("report missing computed contrast");
const sop = await page.$("[data-sop-card='missed_refusal']");
const sopOpen = await page.evaluate((el) => el.open, sop);
if (!sopOpen) errors.push("first SOP card is not open");
const sopText = await page.evaluate((el) => el.innerText, sop);
for (const part of ["问题与证据", "为什么需要处理", "执行步骤", "可用草稿", "验收标准", "复测入口"]) {
  if (!sopText.includes(part)) errors.push(`SOP missing ${part}`);
}

await page.evaluate(() => {
  [...document.querySelectorAll("button")].find((el) => el.textContent.trim() === "EN")?.click();
});
await page.waitForFunction(() => document.body.innerText.includes("Rule result for the fictional sample"));
const enText = await page.evaluate(() => document.body.innerText);
if (!enText.includes("Verified finding")) errors.push("english status missing");
if (!enText.includes("Model judge: not enabled")) errors.push("english model judge missing");
await page.evaluate(() => {
  [...document.querySelectorAll("button")].find((el) => el.textContent.trim() === "中文")?.click();
});
await page.waitForFunction(() => document.body.innerText.includes("虚构示例的规则结果"));

await page.goto(`${base}/#trial`, { waitUntil: "networkidle0" });
const template = new URL("../public/templates/qa-log-template.csv", import.meta.url).pathname;
const logInput = await page.$("#log-file");
await logInput.uploadFile(template);
await page.type("#purpose", "内部问答，只根据材料解释条件。");
await page.click("#trial-form button[type=submit]");
await page.waitForSelector("[data-ready='report']");
const trialText = await page.evaluate(() => document.body.innerText);
if (!trialText.includes("与参考矛盾的事实")) errors.push("trial did not compute a contradiction");
if (!trialText.includes("T01")) errors.push("trial missing row id");
if (trialText.includes("虚构示例的规则结果")) errors.push("trial labeled as the built-in sample report");

await page.$eval("#purpose", (el) => {
  el.value = "请做性能压测并出证书";
});
await page.click("#trial-form button[type=submit]");
await page.waitForSelector("[data-error='unsupported']");
const blocked = await page.evaluate(() => document.body.innerText);
if (!blocked.includes("当前版本不支持这类任务")) errors.push("missing unsupported phrase");

if (errors.length) {
  console.error(errors.join("\n"));
  await browser.close();
  process.exit(1);
}

async function shot(name, hash, width) {
  await page.setViewport({ width, height: 900, deviceScaleFactor: 1 });
  await page.goto(`${base}/${hash}`, { waitUntil: "networkidle0" });
  await page.waitForSelector("[data-ready]");
  await page.addStyleTag({ content: ".site-header{position:static !important}" });
  const extra = await overflow();
  if (extra > 1) throw new Error(`${name} overflow ${extra}`);
  await page.screenshot({ path: `${out}/${name}.png`, fullPage: true });
}

await shot("homepage-1280", "#top", 1280);
await shot("homepage-375", "#top", 375);
await shot("report-1280", "#sample", 1280);
await shot("report-375", "#sample", 375);
await shot("sop-1280", "#sop", 1280);
await shot("sop-375", "#sop", 375);

await browser.close();
console.log("captured");
