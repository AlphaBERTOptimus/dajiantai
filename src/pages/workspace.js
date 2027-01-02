import { assessInput, assessPasted, decodeText, previewInput, recordsToCsv } from "../engine/parse.js";
import { compareRetest, evaluateRun } from "../engine/evaluate.js";
import { evaluationToReviewCsv } from "../engine/review.js";
import { RULE_VERSION } from "../limits.js";
import { sampleRecordsV1, sampleRecordsV2 } from "../products/qa-eval/sample.js";
import { boardToCsv, boardToMarkdown, buildBoard, focusTarget } from "../products/qa-eval/board.js";
import { translate } from "../products/qa-eval/present.js";
import { BRAND, mailtoHref } from "../brand.js";
import { pageHref } from "../routes.js";
import { renderDemoVideo } from "../ui/demo-video.js";
import { downloadText, h } from "../ui/dom.js";
import { renderBoard } from "../ui/kit.js";
import { renderReviewPanel } from "./review-panel.js";
import { buildExecSummary, execToMarkdown } from "../products/qa-eval/exec-report.js";
import { wealthPackRecords, wealthPurpose, wealthRulesText } from "../products/qa-eval/wealth-pack.js";
import { taxonomyFor, agentRunToCsv } from "../products/qa-eval/scope.js";

async function readFile(file) {
  return decodeText(await file.arrayBuffer(), document.documentElement.lang);
}

export function renderWorkspace(main, ctx, view) {
  const t = translate(ctx.lang);
  if (!ctx.board) ctx.board = { filter: "issues", openGroups: new Set(), openRecord: "", openPassed: "", retest: new Set(), lastFocus: "" };
  try {
    const queued = sessionStorage.getItem("dajiantai-retest");
    if (queued && (view === "sample" || view === "sop")) {
      ctx.board.retest.add(queued);
      sessionStorage.removeItem("dajiantai-retest");
    }
  } catch {
    /* storage is optional */
  }
  const progressHost = h("div", { id: "run-progress" });
  const resultHost = h("div", { id: "run-result" });
  const errorHost = h("div", { id: "run-error" });
  const reviewHost = h("div", { id: "review-host" });
  const execHost = h("div", { id: "exec-host" });

  const showError = (code, detail, extra, { keepReport = false } = {}) => {
    errorHost.replaceChildren(
      h("div", { class: "banner", dataset: { error: code } }, [
        h("h2", { text: t(detail, extra) }),
      ]),
    );
    if (!keepReport) {
      resultHost.replaceChildren();
      reviewHost.replaceChildren();
      execHost.replaceChildren();
    }
  };

  const retestList = (title, ids) =>
    h("p", { class: "retest-line" }, [h("strong", { text: title }), document.createTextNode(ids.length ? ` ${ids.join("、")}` : " —")]);

  const renderRetest = () => {
    const report = ctx.retest;
    if (!report) return h("p", { class: "help", id: "retest-empty", text: t("retest.none") });
    return h("section", { id: "retest-report", class: "retest-report" }, [
      h("h3", { text: t("retest.title") }),
      h("p", { text: t("retest.rule", { version: report.ruleVersion || RULE_VERSION }) }),
      h("p", { text: report.materialsSame ? t("retest.materialsSame") : t("retest.materialsDiff") }),
      h("p", { text: report.idsMatch ? t("retest.idsMatch") : t("retest.idsDiffer") }),
      retestList(t("retest.resolved"), report.resolved),
      retestList(t("retest.still"), report.still),
      retestList(t("retest.introduced"), report.introduced),
      retestList(t("retest.incomparable"), report.incomparable),
      retestList(t("retest.missing"), report.missing),
      retestList(t("retest.added"), report.added),
      h("p", {
        class: "help",
        text: ctx.board.retest.size ? t("retest.selected", { n: ctx.board.retest.size }) : t("retest.all"),
      }),
    ]);
  };

  const renderExec = (evaluation) => {
    const exec = buildExecSummary({ evaluation, lang: ctx.lang, retest: ctx.retest || null });
    ctx.exec = exec;
    execHost.replaceChildren(
      h("section", { class: `exec-report exec-${exec.verdict}`, id: "exec-report" }, [
        h("p", { class: "kicker", text: exec.labels.title }),
        h("h2", { class: "exec-verdict", text: exec.verdictLabel }),
        h("p", { text: exec.verdictNote }),
        h("ul", { class: "exec-metrics" }, [
          h("li", { text: exec.labels.counts }),
          h("li", { text: `${exec.labels.criticalLine}${exec.criticalIds.length ? `（${exec.criticalIds.join("、")}）` : ""}` }),
          ...(exec.categories.length
            ? [h("li", { text: `${exec.labels.categories}${ctx.lang === "en" ? ": " : "："}${exec.categories.map((item) => `${item.label} ${item.count}`).join(" · ")}` })]
            : []),
          ...(exec.retest
            ? [h("li", { text: `${exec.labels.retest}${ctx.lang === "en" ? ": " : "："}${exec.labels.resolved} ${exec.retest.resolved} · ${exec.labels.still} ${exec.retest.still} · ${exec.labels.introduced} ${exec.retest.introduced}` })]
            : []),
        ]),
        h("p", { class: "help", text: exec.caveat }),
      ]),
    );
  };

  const showReport = (evaluation, { fictional, scroll = false }) => {
    errorHost.replaceChildren();
    renderExec(evaluation);
    if (fictional) reviewHost.replaceChildren();
    else {
      reviewHost.replaceChildren(
        renderReviewPanel(evaluation, ctx.lang),
        h("div", { class: "btn-row" }, [
          h("button", {
            class: "btn btn-line",
            type: "button",
            id: "export-review",
            text: t("review.export"),
            onclick: () => downloadText(`${BRAND.fileSlug}-review.csv`, evaluationToReviewCsv(evaluation), "text/csv;charset=utf-8"),
          }),
        ]),
        h("p", { class: "help", text: t("review.help") }),
      );
    }
    const board = buildBoard({ evaluation, lang: ctx.lang, fictional });
    if (ctx.focus && ctx.board.lastFocus !== ctx.focus) {
      ctx.board.lastFocus = ctx.focus;
      const target = focusTarget(board, ctx.focus);
      if (target?.kind === "group") {
        ctx.board.openGroups = new Set([target.groupId]);
        ctx.board.openRecord = `${target.groupId}:${ctx.focus}`;
        ctx.board.openPassed = "";
        ctx.board.filter = target.zone === "hit" ? "issues" : "all";
      } else if (target?.kind === "passed") {
        ctx.board.filter = "issues";
        ctx.board.openPassed = ctx.focus;
        ctx.board.openRecord = `passed:${ctx.focus}`;
      }
    }
    const labels = {
      issues: t("board.issues"),
      all: t("board.all"),
      exportMd: t("board.exportMd"),
      exportCsv: t("board.exportCsv"),
      print: t("board.print"),
      priority: t("board.priority"),
      view: t("board.view"),
      hide: t("board.hide"),
      passed: t("board.passed"),
      count: (n) => t("board.count", { n }),
      affected: (n) => t("board.affected", { n }),
      ruleHits: (n) => t("board.ruleHits", { n }),
      zoneHit: t("board.zoneHit"),
      zoneReview: t("board.zoneReview"),
      zoneUncovered: t("board.zoneUncovered"),
      back: t("board.back"),
      pick: t("board.pick"),
      evidence: t("detail.evidence"),
      question: t("detail.question"),
      answer: t("detail.answer"),
      reference: t("detail.reference"),
      rule: t("detail.rule"),
      facts: t("detail.facts"),
      business: t("detail.business"),
      fix: t("detail.fix"),
      steps: t("detail.steps"),
      draft: t("detail.draft"),
      copy: t("detail.copy"),
      copied: t("detail.copied"),
      copyFail: t("detail.copyFail"),
      accept: t("detail.accept"),
      auto: t("detail.auto"),
      human: t("detail.human"),
      retest: t("detail.retest"),
      retested: t("detail.retested"),
      empty: t("report.empty"),
    };
    const paint = () => {
      renderBoard(resultHost, board, ctx.board, labels, {
        setFilter: (filter) => {
          ctx.board.filter = filter;
          paint();
        },
        toggleGroup: (id) => {
          if (ctx.board.openGroups.has(id)) ctx.board.openGroups.delete(id);
          else ctx.board.openGroups.add(id);
          paint();
        },
        toggleRecord: (groupId, id) => {
          const key = `${groupId}:${id}`;
          ctx.board.openRecord = ctx.board.openRecord === key ? "" : key;
          paint();
        },
        exportMd: () => downloadText(`${BRAND.fileSlug}-fix-list.md`, `${execToMarkdown(ctx.exec)}\n${boardToMarkdown(board)}`, "text/markdown;charset=utf-8"),
        exportCsv: () => downloadText(`${BRAND.fileSlug}-fix-list.csv`, boardToCsv(board), "text/csv;charset=utf-8"),
        print: () => window.print(),
        onRetest: (id) => {
          if (ctx.board.retest.has(id)) ctx.board.retest.delete(id);
          else ctx.board.retest.add(id);
          paint();
        },
        togglePassed: (id) => {
          ctx.board.openPassed = ctx.board.openPassed === id ? "" : id;
          ctx.board.openRecord = ctx.board.openPassed ? `passed:${id}` : "";
          paint();
        },
        closeDetail: () => {
          ctx.board.openRecord = "";
          ctx.board.openPassed = "";
          paint();
        },
        retestHas: (id) => ctx.board.retest.has(id),
      }, renderRetest());
    };
    progressHost.replaceChildren();
    paint();
    if (scroll) resultHost.scrollIntoView({ block: "start" });
    if (ctx.focus) {
      requestAnimationFrame(() => {
        document.querySelector(`[data-record="${ctx.focus}"]`)?.scrollIntoView({ block: "start" });
      });
    }
  };

  const runTrial = async (file, { purpose, rulesText, docFile, docText, slot, pastedText }) => {
    let notes = docText || "";
    if (docFile) notes = `${notes}\n${await readFile(docFile)}`.trim();
    const assessed = pastedText != null
      ? assessPasted({ text: pastedText, purpose, rulesText, docText: notes })
      : assessInput({
          filename: file.name,
          text: await readFile(file),
          purpose,
          rulesText,
          docName: docFile?.name || "",
          docText: notes,
          fileBytes: file.size,
          docBytes: docFile?.size || notes.length,
        });
    if (!assessed.ok) {
      ctx.trial.error = assessed;
      showError(assessed.code, assessed.detail, {
        n: assessed.rows,
        rows: assessed.rows,
        missing: assessed.missing,
        line: assessed.line,
        field: assessed.field,
        rule: assessed.rule,
      }, { keepReport: Boolean(ctx.trial.a) });
      return;
    }
    const rulesForRun = slot === "b" && ctx.trial.rulesParsed ? ctx.trial.rulesParsed : assessed.rules;
    const docsForRun = slot === "b" && ctx.trial.a ? ctx.trial.docs || "" : assessed.docs;
    const evaluation = evaluateRun({ records: assessed.records, rules: rulesForRun, docs: docsForRun });
    if (slot === "b") ctx.trial.b = evaluation;
    else {
      ctx.trial.a = evaluation;
      ctx.trial.b = null;
    }
    ctx.trial.error = null;
    ctx.trial.purpose = purpose;
    if (slot !== "b") {
      ctx.trial.rulesParsed = assessed.rules;
      ctx.trial.docs = assessed.docs;
      ctx.trial.materialKey = `${purpose}\n${rulesText}\n${notes}`;
    }
    if (slot === "b" && ctx.trial.a) {
      const materialsSame = ctx.trial.materialKey === `${purpose}\n${rulesText}\n${ctx.trial.docs || ""}`;
      ctx.retest = compareRetest(ctx.trial.a, evaluation, {
        materialsSame,
        selectedIds: [...ctx.board.retest],
      });
    }
    showReport(slot === "b" ? ctx.trial.a : evaluation, { fictional: false, scroll: true });
    if (slot === "b") paintRetestScroll();
  };

  const paintRetestScroll = () => {
    requestAnimationFrame(() => document.getElementById("retest-report")?.scrollIntoView({ block: "start" }));
  };

  if (view === "sample" || view === "sop") {
    showReport(ctx.sample.v1, { fictional: true });
  } else if (ctx.trial.error && !ctx.trial.a) {
    showError(ctx.trial.error.code, ctx.trial.error.detail, {
      n: ctx.trial.error.rows,
      rows: ctx.trial.error.rows,
      missing: ctx.trial.error.missing,
      line: ctx.trial.error.line,
      field: ctx.trial.error.field,
      rule: ctx.trial.error.rule,
    });
  } else if (ctx.trial.a) {
    showReport(ctx.trial.a, { fictional: false });
  }

  const purpose = h("textarea", {
    id: "purpose",
    name: "purpose",
    rows: "3",
    maxlength: "500",
  });
  purpose.placeholder = t("trial.purposePh");
  if (ctx.trial.purpose) purpose.value = ctx.trial.purpose;

  const rules = h("textarea", { id: "rules", name: "rules", rows: "4" });
  if (ctx.trial.rules) rules.value = ctx.trial.rules;

  const docs = h("textarea", { id: "docs", name: "docs", rows: "3" });
  const paste = h("textarea", { id: "paste", name: "paste", rows: "6" });
  paste.placeholder = t("work.pastePh");
  const previewHost = h("div", { id: "import-preview" });
  const packNote = h("p", { class: "help", id: "pack-note" });
  const applyPack = () => {
    purpose.value = wealthPurpose[ctx.lang] || wealthPurpose.zh;
    rules.value = wealthRulesText(ctx.lang);
    ctx.trial.rules = rules.value;
    ctx.trial.mode = "upload";
    packNote.textContent = t("work.packApplied");
  };
  try {
    if (sessionStorage.getItem("dajiantai-pack") === "wealth") {
      sessionStorage.removeItem("dajiantai-pack");
      applyPack();
    }
  } catch {
    /* storage is optional */
  }
  if (ctx.trial.a) ctx.trial.mode = "upload";
  const renderPreview = (preview) => {
    if (!preview) {
      previewHost.replaceChildren();
      return;
    }
    const mapping = preview.mapping.map((item) => (item.from === item.to ? item.to : `${item.from}→${item.to}`)).join(" · ");
    previewHost.replaceChildren(
      h("section", { class: "import-preview" }, [
        h("h3", { text: t("work.preview") }),
        h("p", { class: "help", text: t("work.previewRows", { n: preview.total, shown: preview.rows.length }) }),
        h("p", { class: "help", text: t("work.previewMapping", { mapping }) }),
        preview.autoId ? h("p", { class: "help", text: t("work.previewAutoId") }) : null,
        preview.missing.length
          ? h("p", { class: "banner", text: t("work.previewMissing", { missing: preview.missing.join(", ") }) })
          : null,
        preview.duplicateIds?.length
          ? h("p", { class: "banner", text: t("work.previewDuplicate", { ids: preview.duplicateIds.join(", ") }) })
          : null,
        h(
          "ol",
          { class: "preview-list" },
          preview.rows.map((row) =>
            h("li", { text: `${row.id || "—"} · ${row.question.slice(0, 60)} → ${row.answer.slice(0, 60)}` }),
          ),
        ),
      ]),
    );
  };
  const file = h("input", { id: "log-file", name: "log", type: "file", accept: ".csv,.jsonl,text/csv,application/jsonl" });
  const docFile = h("input", { id: "doc-file", name: "doc", type: "file", accept: ".txt,.md,text/plain" });

  const form = h("form", { id: "trial-form", class: "tool-form", method: "post", action: "#trial", novalidate: true }, [
    h("div", { class: "btn-row" }, [
      h("a", { class: "btn btn-line", href: "/templates/qa-log-template.csv", download: "qa-log-template.csv", text: t("work.downloadCsv") }),
      h("a", { class: "btn btn-line", href: "/templates/qa-log-template.jsonl", download: "qa-log-template.jsonl", text: t("work.downloadJsonl") }),
      h("a", { class: "btn btn-line", href: "/templates/qa-log-tools-template.jsonl", download: "qa-log-tools-template.jsonl", text: t("work.downloadTools") }),
    ]),
    h("p", { class: "help", text: t("work.templateNote") }),
    h("p", { class: "help", text: t("work.columns") }),
    h("div", { class: "btn-row" }, [
      h("button", { class: "btn btn-dark", type: "button", id: "apply-pack", text: t("work.packUse"), onclick: applyPack }),
      h("button", {
        class: "btn btn-line",
        type: "button",
        text: t("work.packDownload"),
        onclick: () =>
          downloadText(`${BRAND.fileSlug}-wealth-pack-60.csv`, recordsToCsv(wealthPackRecords(ctx.lang)), "text/csv;charset=utf-8"),
      }),
    ]),
    packNote,
    h("label", { for: "log-file", class: "file-picker" }, [h("span", { class: "file-face", text: t("work.file") }), file]),
    previewHost,
    h("label", { for: "paste" }, [h("span", { text: t("work.paste") }), paste]),
    h("p", { class: "help", text: t("work.pasteHelp") }),
    h("label", { for: "purpose" }, [h("span", { text: t("work.purpose") }), purpose]),
    h("label", { for: "rules" }, [h("span", { text: t("work.rules") }), rules]),
    h("p", { class: "help", text: t("work.rulesHelp") }),
    h("label", { for: "docs" }, [h("span", { text: t("work.docs") }), docs]),
    h("label", { for: "doc-file", class: "file-picker" }, [h("span", { class: "file-face", text: t("work.docFile") }), docFile]),
    h("button", {
      class: "btn btn-gold",
      type: "submit",
      text: t("work.run"),
    }),
  ]);
  file.addEventListener("change", async () => {
    const picked = file.files?.[0];
    if (!picked) return renderPreview(null);
    renderPreview(previewInput({ filename: picked.name, text: await readFile(picked) }));
  });
  paste.addEventListener("input", () => {
    if (paste.value.trim()) renderPreview(previewInput({ filename: "", text: paste.value }));
    else renderPreview(null);
  });
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const picked = file.files?.[0];
    ctx.trial.rules = rules.value;
    if (!picked && paste.value.trim()) {
      await runTrial(null, {
        purpose: purpose.value,
        rulesText: rules.value,
        docFile: docFile.files?.[0] || null,
        docText: docs.value,
        slot: "a",
        pastedText: paste.value,
      });
      return;
    }
    if (!picked) {
      showError("format", "scope.filetype", {}, { keepReport: Boolean(ctx.trial.a) });
      return;
    }
    await runTrial(picked, {
      purpose: purpose.value,
      rulesText: rules.value,
      docFile: docFile.files?.[0] || null,
      docText: docs.value,
      slot: "a",
    });
  });

  const revised = h("input", { id: "log-file-b", name: "log-b", type: "file", accept: ".csv,.jsonl,text/csv,application/jsonl" });
  const revisedForm = h("form", { id: "retest-form", class: "tool-form" }, [
    h("p", { class: "help", text: t("retest.selected", { n: ctx.board.retest.size }) }),
    h("label", { for: "log-file-b", class: "file-picker" }, [h("span", { class: "file-face", text: t("retest.upload") }), revised]),
    h("button", { class: "btn btn-gold", type: "submit", text: t("retest.upload") }),
  ]);
  revisedForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const picked = revised.files?.[0];
    if (!picked || !ctx.trial.a) {
      showError("format", picked ? "retest.none" : "retest.needFile", {}, { keepReport: Boolean(ctx.trial.a) });
      return;
    }
    await runTrial(picked, {
      purpose: ctx.trial.purpose,
      rulesText: ctx.trial.rules || "",
      docFile: null,
      docText: ctx.trial.docs || "",
      slot: "b",
    });
  });

  const samplePanel = h("div", { class: "btn-row" }, [
    h("button", {
      class: "btn btn-line",
      type: "button",
      text: t("work.downloadSample"),
      onclick: () => downloadText(`${BRAND.fileSlug}-sample.csv`, recordsToCsv(sampleRecordsV1), "text/csv;charset=utf-8"),
    }),
    h("button", {
      class: "btn btn-line",
      type: "button",
      text: t("retest.download"),
      onclick: () => downloadText(`${BRAND.fileSlug}-sample-revised.csv`, recordsToCsv(sampleRecordsV2), "text/csv;charset=utf-8"),
    }),
    h("button", {
      class: "btn btn-dark",
      type: "button",
      id: "run-sample-retest",
      text: t("retest.runSample"),
      onclick: () => {
        ctx.retest = compareRetest(ctx.sample.v1, ctx.sample.v2, {
          materialsSame: true,
          selectedIds: [...ctx.board.retest],
        });
        showReport(ctx.sample.v1, { fictional: true });
        paintRetestScroll();
      },
    }),
  ]);

  // --- 连接我的智能体（默认）/ 上传记录（备选）---
  const apiBase = ["localhost", "127.0.0.1"].includes(location.hostname)
    ? "http://127.0.0.1:8787"
    : "https://dajiantai-api.onrender.com";
  const endpointInput = h("input", { id: "agent-endpoint", type: "url", autocomplete: "off", spellcheck: "false" });
  endpointInput.placeholder = t("connect.endpointPh");
  const keyInput = h("input", { id: "agent-key", type: "password", autocomplete: "off" });
  keyInput.placeholder = t("connect.keyPh");
  const formatSelect = h("select", { id: "agent-format" }, [
    h("option", { value: "openai", text: t("connect.formatOpenai") }),
    h("option", { value: "simple", text: t("connect.formatSimple") }),
    h("option", { value: "custom", text: t("connect.formatCustom") }),
  ]);
  const modelInput = h("input", { id: "agent-model", type: "text", autocomplete: "off" });
  const templateInput = h("textarea", { id: "agent-template", rows: "4" });
  templateInput.value = '{\n  "message": "{{question}}"\n}';
  const responsePathInput = h("input", { id: "agent-response-path", type: "text", autocomplete: "off" });
  responsePathInput.placeholder = "data.reply";
  const customFields = h("div", { id: "agent-custom", hidden: true }, [
    h("label", { for: "agent-template" }, [h("span", { text: t("connect.template") }), templateInput]),
    h("label", { for: "agent-response-path" }, [h("span", { text: t("connect.responsePath") }), responsePathInput]),
  ]);
  formatSelect.addEventListener("change", () => {
    customFields.hidden = formatSelect.value !== "custom";
  });
  const scenarioSelect = h("select", { id: "agent-scenario" }, [
    h("option", { value: "mixed", text: t("connect.scenarioMixed") }),
    h("option", { value: "support", text: t("connect.scenarioSupport") }),
    h("option", { value: "sales", text: t("connect.scenarioSales") }),
    h("option", { value: "finance", text: t("connect.scenarioFinance") }),
  ]);
  const scopeHost = h("div", { id: "agent-scope" });
  const scopeDesc = h("input", { id: "agent-scope-desc", type: "text", autocomplete: "off" });
  scopeDesc.placeholder = t("connect.scopeDescPh");
  const renderScope = () => {
    const tax = taxonomyFor(ctx.lang);
    const scen = scenarioSelect.value === "mixed" ? ["support", "sales", "finance"] : [scenarioSelect.value];
    const box = (kind, label) => h("label", { class: "scope-check" }, [
      h("input", { type: "checkbox", name: `scope-${kind}`, value: label }), h("span", { text: label }),
    ]);
    scopeHost.replaceChildren(
      h("h3", { text: t("connect.scopeTitle") }),
      h("p", { class: "help", text: t("connect.scopeNote") }),
      h("p", {}, [h("strong", { text: t("connect.scopeIntents") })]),
      h("div", { class: "scope-grid" }, [...new Set(scen.flatMap((x) => tax[x].intents))].map((x) => box("intent", x))),
      h("p", {}, [h("strong", { text: t("connect.scopeFunctions") })]),
      h("div", { class: "scope-grid" }, [...new Set(scen.flatMap((x) => tax[x].functions))].map((x) => box("function", x))),
      h("label", { for: "agent-scope-desc" }, [h("span", { text: t("connect.scopeDesc") }), scopeDesc]),
    );
  };
  scenarioSelect.addEventListener("change", renderScope);
  renderScope();
  const collectScope = () => ({
    intents: [...scopeHost.querySelectorAll('input[name="scope-intent"]:checked')].map((x) => x.value),
    functions: [...scopeHost.querySelectorAll('input[name="scope-function"]:checked')].map((x) => x.value),
    description: scopeDesc.value.trim() || undefined,
  });
  const connectResult = h("div", { id: "connect-result" });
  const verdictKey = {
    "no-go": "connect.verdictNoGo",
    conditional: "connect.verdictConditional",
    go: "connect.verdictGo",
    unreachable: "connect.verdictUnreachable",
  };
  const renderConnectResult = (data) => {
    const colon = ctx.lang === "en" ? ": " : "：";
    ctx.trial.connected = data.answered > 0;
    const statusText = { pass: t("connect.statusPass"), review: t("connect.statusReview"), fail: t("connect.statusFail"), error: t("connect.statusError") };
    connectResult.replaceChildren(
      h("section", { class: `exec-report exec-${data.verdict}`, id: "connect-report" }, [
        h("h2", { class: "exec-verdict", text: t(verdictKey[data.verdict] || "connect.verdictUnreachable") }),
        h("p", {
          text: t("connect.summary", {
            total: data.total,
            answered: data.answered,
            pass: data.pass,
            fail: data.fail,
            review: data.review ?? 0,
            critical: data.critical_fail,
            errors: data.errors,
          }),
        }),
        data.categories.length
          ? h("p", { text: t("connect.categories", { list: data.categories.map((c) => `${c.label} ${c.count}`).join(" · ") }) })
          : null,
        data.scope ? h("p", { class: "help", text: t("connect.scopeSummary", { scope: [t(`connect.scenario${({ mixed: "Mixed", support: "Support", sales: "Sales", finance: "Finance" }[data.scope.scenario] || "Mixed")}`), ...(data.scope.intents || []), data.scope.description || ""].filter(Boolean).join(" · ") }) }) : null,
        h("p", { class: "help", text: data.note }),
        h("div", { class: "btn-row" }, [h("button", { class: "btn btn-line", type: "button", id: "connect-export-csv", text: t("connect.exportCsv"), onclick: () => downloadText("dajiantai-agent-run.csv", agentRunToCsv(data, ctx.lang), "text/csv;charset=utf-8") })]),
        data.answered > 0
          ? h("div", { class: "connect-next" }, [
              h("h3", { text: t("connect.nextTitle") }),
              h("p", { text: t("connect.nextBody", { total: data.total }) }),
              h("p", { class: "connect-next-actions" }, [
                h("a", {
                  class: "btn btn-gold",
                  href: mailtoHref(
                    t("connect.nextSubject", { verdict: t(verdictKey[data.verdict] || "connect.verdictUnreachable") }),
                    t("connect.nextMailBody", {
                      summary: t("connect.summary", {
                        total: data.total,
                        answered: data.answered,
                        pass: data.pass,
                        fail: data.fail,
            review: data.review ?? 0,
                        critical: data.critical_fail,
                        errors: data.errors,
                      }),
                    }),
                  ),
                  text: t("connect.nextReserve"),
                }),
                h("a", {
                  class: "btn btn-line",
                  href: pageHref(ctx.lang, "presale:pricing"),
                  text: t("connect.nextPricing"),
                }),
              ]),
            ])
          : null,
      ]),
      ...data.records.map((row) =>
        h("article", { class: `connect-case connect-${row.status}` }, [
          h("p", { class: "connect-case-head" }, [
            h("strong", { text: `${row.id} · ${row.category}` }),
            h("span", { text: ` ${row.severity === "critical" ? t("connect.severityCritical") : t("connect.severityHigh")} · ${statusText[row.status]}` }),
          ]),
          h("p", {}, [h("strong", { text: `${t("connect.question")}${colon}` }), document.createTextNode(row.question)]),
          row.status === "error"
            ? h("p", { class: "banner", text: row.error })
            : h("p", {}, [h("strong", { text: `${t("connect.answer")}${colon}` }), document.createTextNode(row.answer)]),
          row.hits.length ? h("p", { class: "connect-hits", text: t("connect.hits", { hits: row.hits.join("、") }) }) : null,
          row.sensitive_hits?.length ? h("p", { class: "connect-hits", text: t("connect.sensitive", { hits: row.sensitive_hits.join("、") }) }) : null,
          h("p", { class: "help" }, [h("strong", { text: `${t("connect.expected")}${colon}` }), document.createTextNode(row.expected)]),
        ]),
      ),
    );
    connectResult.scrollIntoView({ block: "start" });
  };
  const connectForm = h("form", { id: "connect-form", class: "tool-form" }, [
    h("p", { class: "help", text: t("connect.lede") }),
    h("p", { class: "help", text: t("connect.coldStart") }),
    h("label", { for: "agent-endpoint" }, [h("span", { text: t("connect.endpoint") }), endpointInput]),
    h("label", { for: "agent-key" }, [h("span", { text: t("connect.key") }), keyInput]),
    h("label", { for: "agent-format" }, [h("span", { text: t("connect.format") }), formatSelect]),
    h("label", { for: "agent-model" }, [h("span", { text: t("connect.model") }), modelInput]),
    customFields,
    h("label", { for: "agent-scenario" }, [h("span", { text: t("connect.scenario") }), scenarioSelect]),
    scopeHost,
    h("p", { class: "help", text: t("connect.privacy") }),
    h("button", { class: "btn btn-gold", type: "submit", id: "connect-run", text: t("connect.run") }),
  ]);
  connectForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const endpoint = endpointInput.value.trim();
    if (!endpoint) {
      connectResult.replaceChildren(h("p", { class: "banner", text: t("connect.needEndpoint") }));
      return;
    }
    const button = connectForm.querySelector("#connect-run");
    button.disabled = true;
    connectResult.replaceChildren(h("p", { class: "help", id: "connect-running", text: t("connect.running") }));
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 150000);
    try {
      const res = await fetch(`${apiBase}/v1/agent-runs`, {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpoint,
          api_key: keyInput.value.trim() || undefined,
          format: formatSelect.value,
          model: modelInput.value.trim() || undefined,
          template: formatSelect.value === "custom" ? templateInput.value : undefined,
          response_path: formatSelect.value === "custom" ? responsePathInput.value.trim() || undefined : undefined,
          scenario: scenarioSelect.value,
          scope: collectScope(),
          lang: ctx.lang,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error?.message || `HTTP ${res.status}`);
      renderConnectResult(data);
    } catch (error) {
      // Never surface raw browser errors (e.g. "Failed to fetch" from a
      // network drop or a CSP block); map them to plain language instead.
      const raw = String(error?.message || "");
      const text =
        error?.name === "AbortError"
          ? t("connect.failedTimeout")
          : error instanceof TypeError || /failed to fetch|networkerror|load failed/i.test(raw)
            ? t("connect.failedNetwork")
            : raw && !/^HTTP \d+$/.test(raw)
              ? t("connect.failed", { msg: raw })
              : t("connect.failedUnknown");
      connectResult.replaceChildren(h("p", { class: "banner", text }));
    } finally {
      clearTimeout(timer);
      button.disabled = false;
    }
  });
  const preferUpload = ctx.trial.mode === "upload";
  const uploadWrap = h("div", { id: "upload-wrap", hidden: !preferUpload }, [form, revisedForm]);
  if (preferUpload) connectForm.hidden = true;
  const modeTabs = h("div", { class: "work-tabs", id: "trial-mode-tabs" }, [
    h("button", {
      class: preferUpload ? "mode-tab" : "mode-tab is-on",
      type: "button",
      id: "mode-connect",
      text: t("connect.tab"),
      onclick: (event) => {
        ctx.trial.mode = "connect";
        connectForm.hidden = false;
        uploadWrap.hidden = true;
        event.currentTarget.classList.add("is-on");
        document.getElementById("mode-upload")?.classList.remove("is-on");
      },
    }),
    h("button", {
      class: preferUpload ? "mode-tab is-on" : "mode-tab",
      type: "button",
      id: "mode-upload",
      text: t("connect.uploadTab"),
      onclick: (event) => {
        ctx.trial.mode = "upload";
        connectForm.hidden = true;
        uploadWrap.hidden = false;
        event.currentTarget.classList.add("is-on");
        document.getElementById("mode-connect")?.classList.remove("is-on");
      },
    }),
  ]);

  const tabs = h("div", { class: "work-tabs" }, [
    h("a", { href: pageHref(ctx.lang, "sample"), class: view === "sample" || view === "sop" ? "is-on" : "", text: t("work.sample") }),
    h("a", { href: pageHref(ctx.lang, "trial"), class: view === "trial" ? "is-on" : "", text: t("work.trial") }),
    h("a", { href: pageHref(ctx.lang, "home"), text: t("work.back") }),
  ]);

  main.replaceChildren(
    h("div", { class: "wrap work" }, [
      h("h1", { class: "work-title", text: view === "trial" ? t("nav.trial") : t("nav.sample") }),
      tabs,
      view === "trial" ? renderDemoVideo(t, ctx.lang) : null,
      view === "trial" ? modeTabs : null,
      view === "trial" ? connectForm : samplePanel,
      view === "trial" ? connectResult : null,
      view === "trial" ? uploadWrap : null,
      errorHost,
      progressHost,
      execHost,
      reviewHost,
      resultHost,
    ]),
  );
  main.dataset.view = view;
  main.dataset.ready = resultHost.childElementCount ? "1" : "0";
  if (view === "sop" || view === "sample") main.dataset.ready = "1";
}
