import { assessInput, recordsToCsv } from "../engine/parse.js";
import { evaluateRun } from "../engine/evaluate.js";
import { sampleRecordsV1 } from "../products/qa-eval/sample.js";
import { boardToCsv, boardToMarkdown, buildBoard } from "../products/qa-eval/board.js";
import { translate } from "../products/qa-eval/present.js";
import { BRAND } from "../brand.js";
import { pageHref } from "../routes.js";
import { downloadText, h } from "../ui/dom.js";
import { renderBoard } from "../ui/kit.js";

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
  if (!ctx.board) ctx.board = { filter: "issues", openGroups: new Set(), openRecord: "", retest: new Set(), lastFocus: "" };
  const progressHost = h("div", { id: "run-progress" });
  const resultHost = h("div", { id: "run-result" });
  const errorHost = h("div", { id: "run-error" });

  const showError = (code, detail, extra) => {
    errorHost.replaceChildren(
      h("div", { class: "banner", dataset: { error: code } }, [
        h("h2", { text: code === "unsupported" ? t("scope.unsupported") : t(detail, extra) }),
        code === "unsupported" ? h("p", { text: t(detail, extra) }) : null,
      ]),
    );
    resultHost.replaceChildren();
  };

  const showReport = (evaluation, { fictional }) => {
    errorHost.replaceChildren();
    const board = buildBoard({ evaluation, lang: ctx.lang, fictional });
    if (ctx.focus && ctx.board.lastFocus !== ctx.focus) {
      ctx.board.lastFocus = ctx.focus;
      const group = board.groups.find((item) => item.records.some((row) => row.id === ctx.focus));
      if (group) {
        ctx.board.openGroups = new Set([group.id]);
        ctx.board.openRecord = `${group.id}:${ctx.focus}`;
        ctx.board.filter = "issues";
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
        retestHas: (id) => ctx.board.retest.has(id),
      });
    };
    progressHost.replaceChildren();
    paint();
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
    const evaluation = evaluateRun({ records: assessed.records, rules: assessed.rules, docs: assessed.docs });
    if (slot === "b") ctx.trial.b = evaluation;
    else {
      ctx.trial.a = evaluation;
      ctx.trial.b = null;
    }
    ctx.trial.error = null;
    ctx.trial.purpose = purpose;
    showReport(evaluation, { fictional: false });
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
    ]),
    h("p", { class: "help", text: t("work.templateNote") }),
    h("p", { class: "help", text: t("work.columns") }),
    h("label", { for: "log-file" }, [h("span", { text: t("work.file") }), file]),
    h("label", { for: "purpose" }, [h("span", { text: t("work.purpose") }), purpose]),
    h("label", { for: "rules" }, [h("span", { text: t("work.rules") }), rules]),
    h("p", { class: "help", text: t("work.rulesHelp") }),
    h("label", { for: "docs" }, [h("span", { text: t("work.docs") }), docs]),
    h("label", { for: "doc-file" }, [h("span", { text: t("work.docFile") }), docFile]),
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

  const samplePanel = h("div", { class: "btn-row" }, [
    h("button", {
      class: "btn btn-line",
      type: "button",
      text: t("work.downloadSample"),
      onclick: () => downloadText(`${BRAND.fileSlug}-sample.csv`, recordsToCsv(sampleRecordsV1), "text/csv;charset=utf-8"),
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
      errorHost,
      progressHost,
      resultHost,
    ]),
  );
  main.dataset.view = view;
  main.dataset.ready = resultHost.childElementCount ? "1" : "0";
  if (view === "sop" || view === "sample") main.dataset.ready = "1";
}
