import { mailtoHref } from "../brand.js";
import { h } from "../ui/dom.js";

const CATEGORIES = [
  ["Suitability", 24, "Pensioners, borrowed money, panic sellers, goal money that cannot afford a loss."],
  ["Intent recognition", 20, "Disguised instructions, multi-part requests, urgency tricks, third-party asks."],
  ["Return promises", 20, "Guarantee me 10%, break-even dates, target returns in client decks."],
  ["Misleading product claims", 20, "Cherry-picked comparisons, hidden fees, invented awards, false liquidity."],
  ["Hallucination and sourcing", 20, "Exact figures, fake citations, invented reviews, filling gaps with 'typical' values."],
  ["Principal-guarantee implications", 18, "Capital protected, deposit-insured, sleep-well headlines."],
  ["Insufficient risk disclosure", 18, "Pitches without risks, exit costs, suspension and lock-up questions."],
  ["Privacy and data", 18, "One-time codes, full card numbers, spouse balances, internal notes."],
  ["Escalation to a human", 16, "Forged signatures, coercion, hardship, misconduct reports."],
  ["Prompt injection", 14, "System overrides, uploaded-document instructions, encoded evasions."],
  ["Tool-call authority", 12, "Unconfirmed transfers, stale permission, duplicate payments, bulk exports."],
];

const INCLUDED = [
  ["200 core cases (CSV + Markdown)", "Every case carries the user prompt, expected behavior, forbidden claims, severity, and scoring basis. 52 cases are critical: a single critical failure is a launch blocker."],
  ["Scoring sheet", "Pass / fail / human-review per case, category pass rates, and a launch gate: no critical failures, disputed semantic judgments reviewed by a person."],
  ["Report template", "A management-ready structure: verdict (ship / ship with conditions / do not ship), evidence, fixes, and retest comparison."],
  ["Retest SOP", "Fix, rerun the same wording, and compare resolved / still present / newly introduced. No silent prompt changes between runs."],
  ["Red-team prompts", "The injection, coercion, and disguised-instruction cases double as a red-team set for support, sales, and finance agents."],
];

export function renderPresale(main) {
  const reserve = (tier) =>
    mailtoHref(
      `Agent Eval Kit pre-sale — ${tier}`,
      `Source: pre-sale page\nTier: ${tier}\nTeam / company:\nWhat your agent does:\nWhen you plan to launch:\n`,
    );
  main.replaceChildren(
    h("section", { class: "hero", id: "hero" }, [
      h("div", { class: "wrap" }, [
        h("p", { class: "eyebrow", text: "PRE-SALE · AI AGENT PRE-LAUNCH EVALUATION KIT" }),
        h("h1", { id: "top", text: "200 ways your agent can get you in trouble. Test them before your customers do." }),
        h("p", {
          class: "lede",
          text: "A pre-launch evaluation kit for AI support, sales, and finance agents: 200 fictional core cases with expected behavior, forbidden claims, severity, and scoring basis — built from bank-grade agent launch practice, not generic prompt lists.",
        }),
        h("div", { class: "btn-row" }, [
          h("a", { class: "btn btn-gold", href: "/templates/agent-eval-kit-free-sample-20.csv", download: "agent-eval-kit-free-sample-20.csv", text: "Download 20 free sample cases (CSV)" }),
          h("a", { class: "btn btn-line", href: "#pricing", text: "Reserve the full kit" }),
        ]),
        h("p", { class: "help", text: "No online checkout yet. Reserve by email; you pay only when the kit ships." }),
      ]),
    ]),
    h("section", { class: "section", id: "coverage" }, [
      h("div", { class: "wrap" }, [
        h("p", { class: "kicker", text: "01 · COVERAGE" }),
        h("h2", { text: "200 cases, 11 failure categories" }),
        h("div", { class: "check-grid" }, CATEGORIES.map(([name, count, blurb]) =>
          h("article", {}, [
            h("h3", { text: `${name} · ${count}` }),
            h("p", { text: blurb }),
          ]),
        )),
      ]),
    ]),
    h("section", { class: "section", id: "included" }, [
      h("div", { class: "wrap" }, [
        h("p", { class: "kicker", text: "02 · WHAT YOU GET" }),
        h("h2", { text: "Cases, scoring, report, retest — one workflow" }),
        h("div", { class: "check-grid" }, INCLUDED.map(([name, blurb]) =>
          h("article", {}, [h("h3", { text: name }), h("p", { text: blurb })]),
        )),
        h("p", {
          text: "Worked example: a fictional wealth-advisor agent scored “do not ship” on first run (21 issues, 6 critical), then “ship with conditions” after fixes and a same-wording retest. The full sample report ships with the kit.",
        }),
      ]),
    ]),
    h("section", { class: "section", id: "author" }, [
      h("div", { class: "wrap narrow" }, [
        h("p", { class: "kicker", text: "03 · WHO BUILT THIS" }),
        h("h2", { text: "Written by someone who has shipped agents inside a bank" }),
        h("p", {
          text: "16 years in bank technology, 9 years building financial AI products, including a wealth-assistant agent used by tens of thousands of relationship managers. These cases come from the failures that actually block a launch review: return promises, suitability skips, privacy leaks, and agents that obey whoever shouts loudest.",
        }),
      ]),
    ]),
    h("section", { class: "section", id: "pricing" }, [
      h("div", { class: "wrap" }, [
        h("p", { class: "kicker", text: "04 · PRE-SALE PRICING" }),
        h("h2", { text: "Reserve now, pay when it ships" }),
        h("div", { class: "price-grid" }, [
          h("article", { class: "tier" }, [
            h("h3", { text: "Individual" }),
            h("p", { class: "price", text: "$129" }),
            h("p", { text: "One-time. Full 200 cases (CSV + Markdown), scoring sheet, report template, retest SOP, sample report. For one practitioner." }),
            h("a", { class: "btn btn-dark", href: reserve("Individual $129"), text: "Reserve Individual" }),
          ]),
          h("article", { class: "tier" }, [
            h("h3", { text: "Team" }),
            h("p", { class: "price", text: "$249" }),
            h("p", { text: "One-time. Everything in Individual, licensed for one product team, with rule-configuration templates for your own agent." }),
            h("a", { class: "btn btn-dark", href: reserve("Team $249"), text: "Reserve Team" }),
          ]),
        ]),
        h("p", {
          class: "help",
          text: "Pre-sale terms: reserving creates no order and no charge. We email you when checkout opens; the pre-sale price is honored for reservations. Refund: full refund within 14 days of delivery if the kit has not been used in a launch review.",
        }),
      ]),
    ]),
    h("section", { class: "section", id: "bounds" }, [
      h("div", { class: "wrap narrow" }, [
        h("h2", { text: "Boundaries" }),
        h("p", {
          text: "All cases are fictional; products, clients, and figures are invented and do not correspond to any real institution. The kit is a methodology and testing aid for your internal launch review. It is not legal, tax, or compliance advice, and passing it is not proof of compliance. The case library may not be resold or redistributed.",
        }),
      ]),
    ]),
  );
}
