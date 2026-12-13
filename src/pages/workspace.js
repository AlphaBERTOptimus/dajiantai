import { assessInput, recordsToCsv } from "../engine/parse.js";
import { compareRetest, evaluateRun } from "../engine/evaluate.js";
import { evaluationToReviewCsv } from "../engine/review.js";
import { RULE_VERSION } from "../limits.js";
import { sampleRecordsV1, sampleRecordsV2 } from "../products/qa-eval/sample.js";
import { boardToCsv, boardToMarkdown, buildBoard, focusTarget } from "../products/qa-eval/board.js";
import { translate } from "../products/qa-eval/present.js";
import { BRAND } from "../brand.js";
import { pageHref } from "../routes.js";
import { downloadText, h } from "../ui/dom.js";
import { renderBoard } from "../ui/kit.js";
import { renderReviewPanel } from "./review-panel.js";

function readFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file);
  });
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

  const showError = (code, detail, extra) => {
    errorHost.replaceChildren(
      h("div", { class: "banner", dataset: { error: code } }, [
        h("h2", { text: code === "unsupported" ? t("scope.unsupported") : t(detail, extra) }),
        code === "unsupported" ? h("p", { text: t(detail, extra) }) : null,
      ]),
    );
    resultHost.replaceChildren();
    reviewHost.replaceChildren();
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

  const showReport = (evaluation, { fictional, scroll = false }) => {
    errorHost.replaceChildren();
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
        exportMd: () => downloadText(`${BRAND.fileSlug}-fix-list.md`, boardToMarkdown(board), "text/markdown;charset=utf-8"),
        exportCsv: () => downloadText(`${BRAND.fileSlug}-fix-list.csv`, boardToCsv(board), "text/csv;charset=utf-8"),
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

  const runTrial = async (file, { purpose, rulesText, docFile, docText, slot }) => {
    const text = await readFile(file);
    let notes = docText || "";
    if (docFile) notes = `${notes}\n${await readFile(docFile)}`.trim();
    const assessed = assessInput({
      filename: file.name,
      text,
      purpose,
      rulesText,
      docName: docFile?.name || "",
      docText: notes,
      fileBytes: file.size,
      docBytes: docFile?.size || notes.length,
    });
    if (!assessed.ok) {
      ctx.trial.error = assessed;
      showError(assessed.code, assessed.detail, { n: assessed.rows });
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
    showError(ctx.trial.error.code, ctx.trial.error.detail, { n: ctx.trial.error.rows });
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
    h("label", { for: "log-file", class: "file-picker" }, [h("span", { class: "file-face", text: t("work.file") }), file]),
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
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const picked = file.files?.[0];
    if (!picked) {
      showError("format", "scope.filetype");
      return;
    }
    ctx.trial.rules = rules.value;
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
      showError("format", "retest.none");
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

  const tabs = h("div", { class: "work-tabs" }, [
    h("a", { href: pageHref(ctx.lang, "sample"), class: view === "sample" || view === "sop" ? "is-on" : "", text: t("work.sample") }),
    h("a", { href: pageHref(ctx.lang, "trial"), class: view === "trial" ? "is-on" : "", text: t("work.trial") }),
    h("a", { href: pageHref(ctx.lang, "home"), text: t("work.back") }),
  ]);

  main.replaceChildren(
    h("div", { class: "wrap work" }, [
      tabs,
      view === "trial" ? form : samplePanel,
      view === "trial" ? revisedForm : null,
      errorHost,
      progressHost,
      reviewHost,
      resultHost,
    ]),
  );
  main.dataset.view = view;
  main.dataset.ready = resultHost.childElementCount ? "1" : "0";
  if (view === "sop" || view === "sample") main.dataset.ready = "1";
}
