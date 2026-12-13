import { groupsForFilter } from "../products/qa-eval/board.js";
import { h } from "./dom.js";

export function renderProgress(container, steps, lockedLabel) {
  container.replaceChildren();
  const list = h(
    "ol",
    { class: "progress" },
    steps.map((step) =>
      h("li", { class: `progress-step is-${step.state}` }, [
        h("span", { class: "progress-mark", text: step.state === "locked" ? "–" : step.state === "done" ? "✓" : "" }),
        h("span", { class: "progress-label", text: step.label }),
        step.state === "locked" ? h("span", { class: "pill pill-locked", text: lockedLabel }) : null,
      ]),
    ),
  );
  container.append(list);
  return list;
}

export function renderPricing(container, tiers, onLocked, plannedLabel = "") {
  container.replaceChildren();
  const grid = h(
    "div",
    { class: "price-grid" },
    tiers.map((tier) => {
      const action =
        tier.action === "go" || tier.action === "apply"
          ? h("a", { class: "btn btn-gold", href: tier.href || "#/sample", text: tier.actionLabel })
          : h("p", { class: "planned-state" }, [
              h("span", { class: "pill pill-locked", text: plannedLabel || tier.actionLabel }),
              document.createTextNode(tier.detail || tier.actionLabel),
            ]);
      return h("article", { class: `tier${tier.action === "go" ? " tier-on" : ""}` }, [
        h("h3", { text: tier.name }),
        h("p", { class: "price", text: tier.price }),
        h("p", { class: "tier-detail", text: tier.detail }),
        h(
          "ul",
          {},
          tier.items.map((item) =>
            h("li", {}, [
              tier.planned ? h("span", { class: "pill pill-review", text: plannedLabel }) : null,
              document.createTextNode(item),
            ]),
          ),
        ),
        action,
      ]);
    }),
  );
  container.append(grid);
}

function renderDiff(parts) {
  return h(
    "p",
    { class: "diff" },
    parts.map((part) => {
      if (part.type === "same") return document.createTextNode(part.text);
      return h(part.type === "del" ? "del" : "ins", { text: part.text });
    }),
  );
}

export function renderSopCard(card, { onRetest, open = false }) {
  const body = h("div", { class: "sop-body" }, [
    h("h4", { text: card.sections ? "" : "" }),
  ]);
  body.replaceChildren(
    h("section", {}, [
      h("h4", { text: card.labels.problem }),
      h("p", { text: card.problem }),
      ...card.quotes.map((quote) =>
        h("blockquote", {}, [h("span", { class: "quote-label", text: quote.label }), h("p", { text: quote.text })]),
      ),
    ]),
    h("section", {}, [h("h4", { text: card.labels.why }), h("p", { text: card.why })]),
    h("section", {}, [
      h("h4", { text: card.labels.steps }),
      h(
        "ol",
        {},
        card.steps.map((step) => h("li", { text: step })),
      ),
    ]),
    h("section", {}, [h("h4", { text: card.labels.draft }), h("pre", { text: card.draft })]),
    h("section", {}, [h("h4", { text: card.labels.acceptance }), h("p", { text: card.acceptance })]),
    h("section", { class: "sop-retest" }, [
      h("h4", { text: card.labels.retest }),
      h("button", { type: "button", class: "btn btn-dark", text: card.retestLabel, onclick: () => onRetest?.(card) }),
    ]),
  );
  const details = h("details", { class: `sop-card is-${card.status}`, dataset: { sopCard: card.id }, open: open || undefined }, [
    h("summary", {}, [
      h("span", { class: `pill pill-${card.status}`, text: card.statusLabel }),
      h("span", { class: "sop-title", text: card.title }),
    ]),
    body,
  ]);
  return details;
}

export function renderReport(container, report, handlers) {
  container.replaceChildren();
  const labels = {
    problem: report.sopLabels.problem,
    why: report.sopLabels.why,
    steps: report.sopLabels.steps,
    draft: report.sopLabels.draft,
    acceptance: report.sopLabels.acceptance,
    retest: report.sopLabels.retest,
  };
  const root = h("article", { class: "report", dataset: { ready: "report", product: report.productId } }, [
    h("header", { class: "report-head" }, [
      report.fictional ? h("p", { class: "stamp", translate: "no", text: report.fictionalLabel }) : null,
      h("h2", { text: report.title }),
      h("p", { class: "model-off", text: report.modelJudge.label }),
    ]),
    h(
      "div",
      { class: "stat-grid" },
      ["total", "fail", "pass", "pending", "verifiedFindings", "mean"].map((key) =>
        h("div", { class: "stat" }, [
          h("span", { text: report.summaryLabels[key] }),
          h("strong", { text: String(report.summary[key === "verifiedFindings" ? "verifiedFindings" : key]) }),
        ]),
      ),
    ),
    h("p", { class: "score-note", text: report.scoreNote }),
    h("section", { class: "honesty" }, [
      h("h3", { text: report.honestyTitle }),
      h(
        "ul",
        {},
        report.honesty.map((item) => h("li", { text: item })),
      ),
      h("p", { text: report.methodNote }),
    ]),
    report.categories.length
      ? h(
          "ul",
          { class: "cat-list" },
          report.categories.map((cat) => h("li", {}, [h("span", { text: cat.label }), h("strong", { text: String(cat.count) })])),
        )
      : null,
    h(
      "div",
      { class: "record-list" },
      report.records.map((row, index) =>
        h("details", { class: `record is-${row.status}`, open: index === report.records.findIndex((item) => item.status === "fail") ? true : undefined }, [
          h("summary", {}, [
            h("span", { class: "record-id", text: row.id }),
            h("span", { class: `pill pill-${row.status}`, text: row.statusLabel }),
            h("span", { class: "record-score", text: row.scoreLabel }),
          ]),
          h("div", { class: "record-body" }, [
            row.chips.length ? h("p", { class: "chips" }, row.chips.map((chip) => h("span", { class: "pill", text: chip }))) : null,
            row.findingLabels.length
              ? h("p", { class: "finding-line", text: row.findingLabels.join(" · ") })
              : null,
            ...row.fields.map((field) => h("p", {}, [h("span", { class: "quote-label", text: field.label }), document.createTextNode(field.value)])),
            row.diff ? h("div", {}, [h("span", { class: "quote-label", text: row.diffCaption }), renderDiff(row.diff)]) : null,
          ]),
        ]),
      ),
    ),
    h(
      "div",
      { class: "sop-list", id: "sop-list" },
      report.sop.map((card, index) => renderSopCard({ ...card, labels }, { onRetest: handlers.onRetest, open: index === 0 })),
    ),
    report.comparison ? renderComparison(report.comparison) : h("div", { id: "comparison" }),
    h("aside", { class: "paywall", id: "paywall" }, [
      h("h3", { text: report.paywall.title }),
      h("p", { text: report.paywall.body }),
      h("button", {
        type: "button",
        class: "btn btn-line",
        text: report.paywall.actionLabel,
        onclick: () => handlers.onLocked?.(),
      }),
      h("p", { id: "pay-live", class: "live", role: "status" }),
    ]),
  ]);
  container.append(root);
}

export function renderComparison(comparison) {
  return h("section", { class: "compare", id: "comparison" }, [
    h("h3", { text: comparison.title }),
    h("p", { text: comparison.note }),
    h(
      "div",
      { class: "compare-metrics" },
      comparison.metrics.map((metric) =>
        h("div", {}, [
          h("span", { text: metric.label }),
          h("strong", { text: `${metric.left} → ${metric.right}` }),
        ]),
      ),
    ),
    h(
      "div",
      { class: "compare-table" },
      [
        h("div", { class: "compare-row compare-head" }, [
          h("span", { text: "ID" }),
          h("span", { text: comparison.leftLabel }),
          h("span", { text: comparison.rightLabel }),
          h("span", { text: "" }),
        ]),
        ...comparison.rows.map((row) =>
          h("div", { class: `compare-row is-${row.change}` }, [
            h("span", { text: row.id }),
            h("span", { text: `${row.leftScore} · ${row.leftStatusLabel}` }),
            h("span", { text: row.rightScore == null ? "—" : `${row.rightScore} · ${row.rightStatusLabel}` }),
            h("span", { text: row.changeLabel }),
          ]),
        ),
      ],
    ),
  ]);
}

function renderDetail(row, labels, handlers) {
  const copyState = h("p", { class: "live", role: "status" });
  return h("div", { class: "detail", dataset: { record: row.id, category: row.category } }, [
    h("div", { class: "detail-col" }, [
      h("h3", { text: labels.evidence }),
      h("h4", { text: labels.question }),
      h("p", { text: row.question || labels.empty }),
      h("h4", { text: labels.answer }),
      h("p", { text: row.answer || labels.empty }),
      h("h4", { text: labels.reference }),
      h("p", { text: row.reference || labels.empty }),
      h("h4", { text: labels.rule }),
      h("p", {}, [h("span", { class: `pill pill-${row.tone}`, text: row.statusLabel }), document.createTextNode(` ${row.title}`)]),
      h("h4", { text: labels.facts }),
      h("ul", {}, row.ruleFacts.map((item) => h("li", { text: item }))),
      h("h4", { class: "review-label", text: labels.business }),
      h("ul", { class: "review-list" }, row.business.map((item) => h("li", { text: item }))),
    ]),
    h("div", { class: "detail-col" }, [
      h("h3", { text: labels.fix }),
      h("h4", { text: labels.steps }),
      h("ol", {}, row.steps.map((step) => h("li", { text: step }))),
      h("h4", { text: labels.draft }),
      h("p", { class: "draft-note", text: row.draftNote }),
      h("pre", { text: row.draft || "" }),
      row.draft
        ? h("button", {
            type: "button",
            class: "btn btn-line",
            text: labels.copy,
            onclick: async () => {
              try {
                await navigator.clipboard.writeText(row.draft);
                copyState.textContent = labels.copied;
              } catch {
                copyState.textContent = labels.copyFail;
              }
            },
          })
        : null,
      copyState,
      h("h4", { text: labels.accept }),
      h("p", {}, [h("span", { class: "pill pill-hit", text: labels.auto }), document.createTextNode(` ${row.autoCheck}`)]),
      h("p", {}, [h("span", { class: "pill pill-review", text: labels.human }), document.createTextNode(` ${row.humanCheck}`)]),
      h("button", {
        type: "button",
        class: "btn btn-dark",
        text: handlers.retestHas(row.id) ? labels.retested : labels.retest,
        onclick: () => handlers.onRetest(row.id),
      }),
    ]),
  ]);
}

function recordButton(row, groupId, ui, handlers) {
  const key = `${groupId}:${row.id}`;
  const on = ui.openRecord === key;
  return h("button", {
    type: "button",
    class: `row-toggle${on ? " is-on" : ""}`,
    text: row.question ? `${row.id} · ${row.question}` : row.title,
    "aria-pressed": on ? "true" : "false",
    onclick: () => handlers.toggleRecord(groupId, row.id),
  });
}

function findOpen(groups, passed, ui) {
  for (const group of groups) {
    const row = group.records.find((item) => ui.openRecord === `${group.id}:${item.id}`);
    if (row) return { row, groupId: group.id };
  }
  if (ui.openPassed) {
    const row = passed.find((item) => item.id === ui.openPassed);
    if (row) return { row, groupId: "passed" };
  }
  return null;
}

export function renderSampleCard(row, labels, { href, onRetest }) {
  return h("aside", { class: "hero-card", dataset: { record: row.id } }, [
    h("p", { class: "eyebrow", text: row.id }),
    h("h2", { text: labels.answer }),
    h("p", { text: row.answer }),
    h("h3", { text: labels.evidence }),
    h("ul", {}, (row.ruleFacts || []).map((item) => h("li", { text: item }))),
    h("p", { class: "help", text: labels.human }),
    h("div", { class: "btn-row" }, [
      h("a", { class: "btn btn-gold", href, text: labels.viewFix }),
      h("a", {
        class: "btn btn-line",
        href,
        text: labels.addRetest,
        onclick: () => onRetest?.(row.id),
      }),
    ]),
  ]);
}

export function renderBoard(container, board, ui, labels, handlers, retestNode = null) {
  const filter = ui.filter || "issues";
  const groups = groupsForFilter(board.groups, filter);
  const opened = findOpen(groups, filter === "issues" || ui.openPassed ? board.passed : [], ui);
  const tabs = [
    ["issues", labels.zoneHit],
    ["review", labels.zoneReview],
    ["uncovered", labels.zoneUncovered],
  ];
  container.replaceChildren(
    h("article", { class: "board", id: "results", dataset: { ready: "report" } }, [
      board.fictional ? h("p", { class: "stamp", translate: "no", text: board.fictionalLabel }) : null,
      h("h2", { text: board.doneTitle }),
      h("p", { class: "scope-line", text: `${board.scopeLine}｜${board.ruleLine}` }),
      h("p", { class: "scope-line", text: board.materialLine }),
      h("p", { class: "model-off", text: board.modelLine }),
      board.calibrationLine ? h("p", { class: "scope-line", id: "board-calibration", text: board.calibrationLine }) : null,
      h("p", { class: "count-line", text: labels.affected(board.affectedRecordCount) }),
      h("p", { class: "count-line", text: labels.ruleHits(board.ruleHitCount) }),
      h("div", { class: "board-controls" }, [
        ...tabs.map(([id, text]) =>
          h("button", {
            type: "button",
            class: filter === id ? "is-on" : "",
            text,
            "aria-pressed": filter === id ? "true" : "false",
            onclick: () => handlers.setFilter(id),
          }),
        ),
        h("button", { type: "button", text: labels.exportMd, onclick: () => handlers.exportMd() }),
        h("button", { type: "button", text: labels.exportCsv, onclick: () => handlers.exportCsv() }),
      ]),
      h("div", { class: "work-split", dataset: { step: opened ? "detail" : "list" } }, [
        h("div", { class: "list-pane" }, [
          ...groups.map((group) =>
            h("section", { class: `priority-item tone-${group.tone}`, dataset: { group: group.id } }, [
              h("h3", { class: "zone-group" }, [
                h("span", { class: `pill pill-${group.tone}`, text: group.statusLabel }),
                document.createTextNode(group.title),
                h("span", { class: "priority-count", text: labels.count(group.count) }),
              ]),
              h(
                "div",
                { class: "group-rows" },
                group.records.map((row) => recordButton(row, group.id, ui, handlers)),
              ),
            ]),
          ),
          filter === "issues"
            ? h("section", { class: "passed-block", id: "passed-records" }, [
                h("h3", { text: labels.passed }),
                h(
                  "div",
                  { class: "group-rows" },
                  board.passed.map((row) =>
                    recordButton(row, "passed", { ...ui, openRecord: ui.openPassed ? `passed:${ui.openPassed}` : "" }, {
                      ...handlers,
                      toggleRecord: (_groupId, id) => handlers.togglePassed(id),
                    }),
                  ),
                ),
              ])
            : null,
        ]),
        h("div", { class: "detail-pane" }, [
          h("button", {
            type: "button",
            class: "btn btn-line back-to-list",
            text: labels.back,
            onclick: () => handlers.closeDetail?.(),
          }),
          retestNode ? h("div", { class: "retest-slot" }, [retestNode]) : null,
          h("div", { class: "detail-body" }, [
            opened ? renderDetail(opened.row, labels, handlers) : h("p", { class: "help pick-hint", text: labels.pick }),
          ]),
        ]),
      ]),
    ]),
  );
}

export function renderFocusedSop(container, report, handlers) {
  const card = report.sop.find((item) => item.status === "verified") || report.sop[0];
  const labels = {
    problem: report.sopLabels.problem,
    why: report.sopLabels.why,
    steps: report.sopLabels.steps,
    draft: report.sopLabels.draft,
    acceptance: report.sopLabels.acceptance,
    retest: report.sopLabels.retest,
  };
  container.replaceChildren(
    h("article", { class: "report sop-focus", dataset: { ready: "sop" } }, [
      report.fictional ? h("p", { class: "stamp", translate: "no", text: report.fictionalLabel }) : null,
      h("p", { class: "model-off", text: report.modelJudge.label }),
      renderSopCard({ ...card, labels }, { onRetest: handlers.onRetest, open: true }),
    ]),
  );
}
