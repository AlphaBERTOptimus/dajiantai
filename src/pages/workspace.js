import { assessInput, recordsToCsv } from "../engine/parse.js";
import { compareEvaluations, evaluateRun } from "../engine/evaluate.js";
import { sampleRecordsV1 } from "../products/qa-eval/sample.js";
import { buildReport, progressSteps, translate } from "../products/qa-eval/present.js";
import { downloadText, h } from "../ui/dom.js";
import { renderFocusedSop, renderProgress, renderReport } from "../ui/kit.js";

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

  const showReport = (evaluation, { fictional, comparison }) => {
    errorHost.replaceChildren();
    const report = buildReport({
      evaluation,
      lang: ctx.lang,
      fictional,
      mode: fictional ? "sample" : "trial",
      comparison,
    });
    const handlers = {
      onRetest: () => {
        if (fictional) {
          if (location.hash !== "#sample") location.hash = "#sample";
          document.getElementById("comparison")?.scrollIntoView({ behavior: "smooth", block: "start" });
        } else {
          document.getElementById("retest-box")?.scrollIntoView({ behavior: "smooth", block: "start" });
          document.getElementById("retest-file")?.focus();
        }
      },
      onLocked: () => {
        const live = document.getElementById("pay-live");
        if (live) live.textContent = t("price.notOpen");
      },
    };
    renderProgress(
      progressHost,
      progressSteps(ctx.lang, 4).map((step) => ({ ...step, state: "done" })),
      t("loop.locked"),
    );
    if (view === "sop") {
      progressHost.replaceChildren();
      renderFocusedSop(resultHost, report, handlers);
      return;
    }
    renderReport(resultHost, report, handlers);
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
    const comparison = ctx.trial.a && ctx.trial.b ? compareEvaluations(ctx.trial.a, ctx.trial.b) : null;
    showReport(slot === "b" ? ctx.trial.b : ctx.trial.a, { fictional: false, comparison });
  };

  if (view === "sample" || view === "sop") {
    showReport(ctx.sample.v1, { fictional: true, comparison: view === "sop" ? null : ctx.sample.comparison });
  } else if (ctx.trial.error && !ctx.trial.a) {
    showError(ctx.trial.error.code, ctx.trial.error.detail, { n: ctx.trial.error.rows });
  } else if (ctx.trial.a) {
    const comparison = ctx.trial.b ? compareEvaluations(ctx.trial.a, ctx.trial.b) : null;
    showReport(ctx.trial.a, { fictional: false, comparison });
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

  const retestFile = h("input", { id: "retest-file", type: "file", accept: ".csv,.jsonl,text/csv,application/jsonl" });
  const retestBox = h("div", { id: "retest-box", class: "retest-box" }, [
    h("h3", { text: t("trial.second") }),
    h("p", { text: t("trial.memory") }),
    h("label", { for: "retest-file" }, [h("span", { text: t("work.file") }), retestFile]),
    h("button", {
      class: "btn btn-dark",
      type: "button",
      text: t("trial.compare"),
      onclick: async () => {
        const picked = retestFile.files?.[0];
        if (!picked || !ctx.trial.a) return;
        await runTrial(picked, {
          purpose: purpose.value || ctx.trial.purpose || "",
          rulesText: rules.value,
          docFile: null,
          docText: docs.value,
          slot: "b",
        });
      },
    }),
  ]);

  const samplePanel = h("section", { class: "tool-form" }, [
    h("p", { class: "stamp", translate: "no", text: t("work.fictional") }),
    h("h2", { text: t("work.sample") }),
    h("p", { text: ctx.sample.purpose }),
    h("pre", { class: "rules-preview", text: ctx.sample.rulesText }),
    h("div", { class: "btn-row" }, [
      h("button", {
        class: "btn btn-line",
        type: "button",
        text: t("work.downloadSample"),
        onclick: () => downloadText("fictional-qa-log.csv", recordsToCsv(sampleRecordsV1), "text/csv;charset=utf-8"),
      }),
      h("a", { class: "btn btn-line", href: "#sop", text: t("work.openSop") }),
    ]),
  ]);

  const tabs = h("div", { class: "work-tabs" }, [
    h("a", { href: "#sample", class: view === "sample" || view === "sop" ? "is-on" : "", text: t("work.sample") }),
    h("a", { href: "#trial", class: view === "trial" ? "is-on" : "", text: t("work.trial") }),
    h("a", { href: "#top", text: t("work.back") }),
  ]);

  main.replaceChildren(
    h("div", { class: "wrap work" }, [
      tabs,
      view === "trial" ? form : view === "sop" ? null : samplePanel,
      view === "trial" ? retestBox : null,
      errorHost,
      progressHost,
      resultHost,
    ]),
  );
  main.dataset.view = view;
  main.dataset.ready = resultHost.childElementCount ? "1" : "0";
  if (view === "sop" || view === "sample") main.dataset.ready = "1";
}
