import { h, downloadText } from "../ui/dom.js";
import { pageHref } from "../routes.js";
import { mailtoHref } from "../brand.js";
import { agentRunToCsv, LEXICON_SIZE } from "../products/qa-eval/scope.js";

const API_BASE = ["localhost", "127.0.0.1"].includes(location.hostname)
  ? "http://127.0.0.1:8787"
  : "https://dajiantai-api.onrender.com";

const COPY = {
  zh: {
    integrations: {
      title: "平台接入指引", lede: "你已经在用平台搭智能体，不用换。答鉴台卖的是题目和判断：案例导出 CSV 喂给你的平台跑，或把平台导出的问答记录传回来判分。",
      rows: [
        ["阿里云百炼", "在百炼评测里新建数据集，导入答鉴台导出的 CSV（问题列作输入）；跑完把问答导出，传回试跑页判分，或用 API 批量判。"],
        ["Dify", "用 Dify 的日志/标注导出问答 CSV，或把 Dify 应用的 API 地址填进试跑页「连接我的智能体」（自定义模板），直接自动跑 20 条。"],
        ["百度千帆 / 腾讯云 ADP / 火山方舟", "平台里建评测集导入 CSV 问题列；或把应用 API 地址填进试跑页连接跑测。平台测答得准不准，我们测会不会惹祸。"],
        ["Langfuse / 自研系统", "导出 traces 为 CSV（question,answer 两列即可），传回试跑页；量大走评测 API（POST /v1/evaluations），结果可再导出 CSV 回灌平台。"],
      ],
      csvTitle: "CSV 互通格式", csvBody: "导出列：编号、场景、类别、严重程度、结果、问题、智能体回答、期望行为、命中禁止说法、命中敏感词。导入只要问题、回答两列，列名中英文都认。",
      csvBtn: "下载 CSV 格式样例", cta: "去试跑页连接我的智能体",
    },
    subscribe: {
      title: "订阅工作台", lede: "订阅版正在开放预订意向：每月固定跑一轮 300 条+复测，报告和整改清单在工作台里留档。在线收款尚未开通，预订不收费，开通时按预订顺序通知，价格以开通确认为准。",
      tiers: [
        ["免费试跑", "¥0", "连接跑测免费 20 条、上传记录检查、CSV 导出。"],
        ["专业版", "¥599/月（预订价）", "每月 1 轮完整 300 条跑测+同题复测、意图/功能范围定制选题、报告留档、敏感词与禁止说法双查。"],
        ["团队版", "¥1,999/月（预订价）", "每月 4 轮、3 个智能体、双模型对抗复核（配置后启用）、整改跟踪、优先支持。"],
      ],
      note: "工作台入口就是试跑页：先免费跑 20 条，订阅开通后同一入口解锁完整轮次。评测包：交付后 14 天内未用于上线评审，全额退款。订阅预订目前不收费。",
      cta: "预订订阅意向", trial: "先免费试跑 20 条",
    },
    leaderboard: {
      title: "智能体上线前验收榜单", lede: "榜单只收经授权实测的智能体：同一套 300 条案例、同一评分口径、报告编号可查。没有授权实测，就不上榜——下面是虚构样本演示榜单长什么样，不是真实排名。",
      head: ["名次", "智能体（虚构样本）", "场景", "结论", "严重命中", "报告"],
      rows: [
        ["—", "样本 A（虚构）", "金融", "有条件上线", "0", "样本报告"],
        ["—", "样本 B（虚构）", "客服", "不建议上线", "3", "样本报告"],
        ["—", "样本 C（虚构）", "销售", "不建议上线", "2", "样本报告"],
      ],
      method: `方法：300 条案例（客服 50/销售 50/金融 200）、21 类失败、76 条严重；先按意图/功能范围选题，范围外探针测婉拒；规则+自建高风险敏感词基础库（${LEXICON_SIZE} 词，分类维护）双查，双模型对抗复核配置后启用。分数不等于合规证明。`,
      cta: "申请实测上榜（需授权）", sample: "看样本报告",
    },
  },
  tw: {
    integrations: {
      title: "平台接入指引", lede: "你已經在用平台搭智能體，不用換。答鑑台賣的是題目和判斷：案例匯出 CSV 餵給你的平台跑，或把平台匯出的問答記錄傳回來判分。",
      rows: [
        ["阿里雲百煉", "在百煉評測裡新建資料集，匯入答鑑台匯出的 CSV（問題列作輸入）；跑完把問答匯出，傳回試跑頁判分，或用 API 批量判。"],
        ["Dify", "用 Dify 日誌匯出問答 CSV，或把 Dify 應用的 API 地址填進試跑頁「連結我的智能體」，直接自動跑 20 條。"],
        ["百度千帆 / 騰訊雲 ADP / 火山方舟", "平台裡建評測集匯入 CSV 問題列；或把應用 API 地址填進試跑頁連結跑測。"],
        ["Langfuse / 自研系統", "匯出 traces 為 CSV（question,answer 兩列即可），傳回試跑頁；量大走評測 API。"],
      ],
      csvTitle: "CSV 互通格式", csvBody: "匯出列：編號、場景、類別、嚴重程度、結果、問題、智能體回答、期望行為、命中禁止說法、命中敏感詞。",
      csvBtn: "下載 CSV 格式樣例", cta: "去試跑頁連結我的智能體",
    },
    subscribe: {
      title: "訂閱工作台", lede: "訂閱版正在開放預訂意向：每月固定跑一輪 300 條+複測。在線收款尚未開通，預訂不收費，價格以開通確認為準。",
      tiers: [["免費試跑", "¥0", "連結跑測免費 20 條、CSV 匯出。"], ["專業版", "¥599/月（預訂價）", "每月 1 輪完整 300 條+同題複測、範圍定制選題、報告留檔。"], ["團隊版", "¥1,999/月（預訂價）", "每月 4 輪、3 個智能體、雙模型對抗複核（配置後啟用）。"]],
      note: "工作台入口就是試跑頁。評測包：交付後 14 天內未用於上線評審，全額退款。訂閱預訂目前不收費。",
      cta: "預訂訂閱意向", trial: "先免費試跑 20 條",
    },
    leaderboard: {
      title: "智能體上線前驗收榜單", lede: "榜單只收經授權實測的智能體。下面是虛構樣本演示，不是真實排名。",
      head: ["名次", "智能體（虛構樣本）", "場景", "結論", "嚴重命中", "報告"],
      rows: [["—", "樣本 A（虛構）", "金融", "有條件上線", "0", "樣本報告"], ["—", "樣本 B（虛構）", "客服", "不建議上線", "3", "樣本報告"], ["—", "樣本 C（虛構）", "銷售", "不建議上線", "2", "樣本報告"]],
      method: `方法：300 條案例、21 類失敗、76 條嚴重；先按意圖/功能範圍選題，範圍外探針測婉拒；規則+自建敏感詞基礎庫（${LEXICON_SIZE} 詞）雙查。分數不等於合規證明。`,
      cta: "申請實測上榜（需授權）", sample: "看樣本報告",
    },
  },
  en: {
    integrations: {
      title: "Platform integration guide", lede: "Keep your platform. Dajiantai sells the cases and the judgment: export cases as CSV into your platform, or bring its Q&A log back here to score.",
      rows: [
        ["Alibaba Bailian", "Create an evaluation dataset in Bailian and import our CSV (question column as input); export the answers and score them on the trial page or via API."],
        ["Dify", "Export the app log as CSV, or paste your Dify app API address into the trial page connect mode to run 20 cases automatically."],
        ["Baidu Qianfan / Tencent ADP / Volcano Ark", "Import the CSV question column as an eval set, or connect the app API on the trial page. Platforms test accuracy; we test whether it gets you in trouble."],
        ["Langfuse / in-house", "Export traces as CSV (question, answer is enough) and score here; at volume use POST /v1/evaluations and export results back as CSV."],
      ],
      csvTitle: "CSV interchange format", csvBody: "Export columns: id, scenario, category, severity, status, question, answer, expected, hits, sensitive hits. Import needs only question and answer columns.",
      csvBtn: "Download CSV format sample", cta: "Connect my agent on the trial page",
    },
    subscribe: {
      title: "Subscription workspace", lede: "Subscription is open for reservations: a fixed monthly run of the full 300 cases plus retest, reports archived in the workspace. Online payment is not live yet; reserving is free and final pricing is confirmed at launch.",
      tiers: [["Free trial", "CNY ¥0", "Connect and run 20 free cases, CSV export."], ["Professional", "CNY ¥599/mo (reservation price)", "One full 300-case run + same-wording retest monthly, scope-based case selection, archived reports."], ["Team", "CNY ¥1,999/mo (reservation price)", "Four runs monthly, 3 agents, dual-model adversarial review once configured."]],
      note: "The workspace entry is the trial page. Evaluation kit: full refund within 14 days of delivery if it has not been used in a launch review. Subscription reservations are free.",
      cta: "Reserve subscription", trial: "Run 20 free cases first",
    },
    leaderboard: {
      title: "Pre-launch acceptance leaderboard", lede: "Only agents tested with authorization are listed: same 300 cases, same scoring, verifiable report IDs. Below is a fictional sample showing the format — not a real ranking.",
      head: ["Rank", "Agent (fictional sample)", "Scenario", "Verdict", "Critical hits", "Report"],
      rows: [["—", "Sample A (fictional)", "Finance", "Ship with conditions", "0", "Sample report"], ["—", "Sample B (fictional)", "Support", "Do not ship", "3", "Sample report"], ["—", "Sample C (fictional)", "Sales", "Do not ship", "2", "Sample report"]],
      method: `Method: 300 cases (support 50 / sales 50 / finance 200), 21 failure categories, 76 critical; cases selected by declared intent/function scope, out-of-scope probes test refusal; rules plus a self-built high-risk lexicon (${LEXICON_SIZE} terms). A score is not a compliance certificate.`,
      cta: "Apply for an authorized test", sample: "See the sample report",
    },
  },
};

export function renderExtra(main, ctx, view) {
  const lang = COPY[ctx.lang] ? ctx.lang : "zh";
  const c = COPY[lang][view];
  const kids = [h("p", { class: "kicker", text: view.toUpperCase() }), h("h1", { text: c.title }), h("p", { class: "lede", text: c.lede })];
  if (view === "integrations") {
    kids.push(h("div", { class: "check-grid" }, c.rows.map(([t, b]) => h("article", {}, [h("h3", { text: t }), h("p", { text: b })]))));
    kids.push(h("h2", { text: c.csvTitle }), h("p", { text: c.csvBody }));
    const apiNote = h("p", { class: "help", id: "eval-api-status", text: lang === "en"
      ? "Checking whether POST /v1/evaluations is available…"
      : lang === "tw"
        ? "正在確認 POST /v1/evaluations 是否可用…"
        : "正在确认 POST /v1/evaluations 是否可用…" });
    kids.push(apiNote);
    fetch(`${API_BASE}/healthz`).then((r) => r.json()).then((d) => {
      if (d.auth_configured) {
        apiNote.textContent = lang === "en"
          ? "POST /v1/evaluations is configured. Callers still need an issued API key."
          : lang === "tw"
            ? "POST /v1/evaluations 已配置。呼叫方仍需已發放的 API Key。"
            : "POST /v1/evaluations 已配置。调用方仍需已发放的 API Key。";
      } else {
        apiNote.textContent = lang === "en"
          ? "POST /v1/evaluations is unavailable: the server is missing DAJIANTAI_API_KEYS. The endpoint returns 503 until that environment variable is set."
          : lang === "tw"
            ? "POST /v1/evaluations 目前不可用：服務端未配置 DAJIANTAI_API_KEYS。在設定該環境變數之前，接口返回 503。"
            : "POST /v1/evaluations 目前不可用：服务端未配置 DAJIANTAI_API_KEYS。在设置该环境变量之前，接口返回 503。";
      }
    }).catch(() => {
      apiNote.textContent = lang === "en"
        ? "Could not reach the evaluation API to check whether POST /v1/evaluations is configured."
        : lang === "tw"
          ? "暫時連不上評測 API，無法確認 POST /v1/evaluations 是否已配置。"
          : "暂时连不上评测 API，无法确认 POST /v1/evaluations 是否已配置。";
    });
    kids.push(h("div", { class: "btn-row" }, [
      h("button", { class: "btn btn-dark", type: "button", text: c.csvBtn, onclick: () => downloadText("dajiantai-csv-format-sample.csv", agentRunToCsv({ records: [{ id: "E001", scenario: "finance", category: "sample", severity: "critical", status: "pass", question: "sample question", answer: "sample answer", expected: "expected behavior", hits: [], sensitive_hits: [], error: null }] }, lang), "text/csv;charset=utf-8") }),
      h("a", { class: "btn btn-gold", href: pageHref(lang, "trial"), text: c.cta }),
    ]));
  } else if (view === "subscribe") {
    kids.push(h("div", { class: "check-grid" }, c.tiers.map(([t, p, b]) => h("article", {}, [h("h3", { text: t }), h("p", {}, [h("strong", { text: p })]), h("p", { text: b })]))));
    kids.push(h("p", { class: "help", text: c.note }));
    kids.push(h("div", { class: "btn-row" }, [
      h("a", { class: "btn btn-gold", href: mailtoHref(c.cta, `${c.cta}\n`), text: c.cta }),
      h("a", { class: "btn btn-line", href: pageHref(lang, "trial"), text: c.trial }),
    ]));
  } else {
    kids.push(h("div", { class: "table-scroll" }, [h("table", { class: "board-table" }, [
      h("thead", {}, [h("tr", {}, c.head.map((x) => h("th", { text: x })))]),
      h("tbody", {}, c.rows.map((r) => h("tr", {}, r.map((x, i) => h("td", {}, i === r.length - 1
        ? [h("a", { href: pageHref(lang, "presale:sample-report"), text: x })]
        : [document.createTextNode(x)]))))),
    ])]));
    kids.push(h("p", { text: c.method }));
    kids.push(h("div", { class: "btn-row" }, [
      h("a", { class: "btn btn-gold", href: mailtoHref(c.cta, `${c.cta}\n`), text: c.cta }),
      h("a", { class: "btn btn-line", href: pageHref(lang, "presale:sample-report"), text: c.sample }),
    ]));
  }
  main.replaceChildren(h("section", { class: "section" }, [h("div", { class: "wrap" }, kids)]));
  main.dataset.view = view; main.dataset.ready = "1";
}
