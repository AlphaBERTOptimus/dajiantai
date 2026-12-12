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

export function renderPricing(container, tiers, onLocked) {
  container.replaceChildren();
  const grid = h(
    "div",
    { class: "price-grid" },
    tiers.map((tier) => {
      const action =
        tier.action === "go"
          ? h("a", { class: "btn btn-gold", href: tier.href || "#/sample", text: tier.actionLabel })
          : h("button", {
              class: "btn btn-line",
              type: "button",
              text: tier.actionLabel,
              "aria-describedby": "pay-live",
              onclick: () => onLocked?.(tier),
            });
      return h("article", { class: `tier${tier.action === "go" ? " tier-on" : ""}` }, [
        h("h3", { text: tier.name }),
        h("p", { class: "price", text: tier.price }),
        h("p", { class: "tier-detail", text: tier.detail }),
        h(
          "ul",
          {},
          tier.items.map((item) => h("li", { text: item })),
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
