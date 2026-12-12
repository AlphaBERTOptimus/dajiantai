import { h } from "../ui/dom.js";
import { renderPricing, renderProgress } from "../ui/kit.js";
import { homeLoop, pricingTiers, translate } from "../products/qa-eval/present.js";

export function renderHome(main, ctx) {
  const t = translate(ctx.lang);
  const { summary } = ctx.sample.v1;
  const topFindings = ctx.sample.v1.records
    .filter((row) => row.status === "fail")
    .slice(0, 3)
    .map((row) => {
      const finding = row.findings.find((item) => item.status === "verified");
      return `${row.id} · ${t(`cat.${finding.category}`)}`;
    });

  const progressHost = h("div");
  const priceHost = h("div");
  renderProgress(progressHost, homeLoop(ctx.lang), t("loop.locked"));
  renderPricing(priceHost, pricingTiers(ctx.lang), () => {
    const live = document.getElementById("pay-live");
    if (live) live.textContent = t("price.notOpen");
  });

  main.replaceChildren(
    h("section", { class: "hero", id: "top" }, [
      h("div", { class: "wrap hero-grid" }, [
        h("div", {}, [
          h("p", { class: "eyebrow", text: t("hero.eyebrow") }),
          h("h1", { text: t("hero.title") }),
          h("p", { class: "lede", text: t("hero.lede") }),
          h("div", { class: "btn-row" }, [
            h("a", { class: "btn btn-gold", href: "#sample", text: t("hero.primary") }),
            h("a", { class: "btn btn-line", href: "#trial", text: t("hero.secondary") }),
          ]),
          h("p", { class: "hero-note", text: t("hero.note") }),
        ]),
        h("aside", { class: "console" }, [
          h("p", { class: "stamp", translate: "no", text: t("work.fictional") }),
          h("h2", { text: t("hero.consoleTitle") }),
          h("dl", {}, [
            h("div", {}, [h("dt", { text: t("report.total") }), h("dd", { text: String(summary.total) })]),
            h("div", {}, [h("dt", { text: t("report.fail") }), h("dd", { text: String(summary.fail) })]),
            h("div", {}, [h("dt", { text: t("report.verified") }), h("dd", { text: String(summary.verifiedFindings) })]),
            h("div", {}, [h("dt", { text: t("checks.off.t") }), h("dd", { text: t("hero.modelOff") })]),
          ]),
          h(
            "ul",
            {},
            topFindings.map((line) => h("li", { text: line })),
          ),
          h("a", { href: "#sample", text: t("hero.openReport") }),
        ]),
      ]),
    ]),
    h("section", { class: "section", id: "loop" }, [
      h("div", { class: "wrap" }, [
        h("p", { class: "kicker", text: "01" }),
        h("h2", { text: t("loop.title") }),
        h("p", { class: "lede", text: t("loop.note") }),
        progressHost,
      ]),
    ]),
    h("section", { class: "section", id: "method" }, [
      h("div", { class: "wrap" }, [
        h("p", { class: "kicker", text: "02" }),
        h("h2", { text: t("checks.title") }),
        h("p", { class: "lede", text: t("checks.lede") }),
        h("div", { class: "check-grid" }, [
          h("article", {}, [h("h3", { text: t("checks.1.t") }), h("p", { text: t("checks.1.b") })]),
          h("article", {}, [h("h3", { text: t("checks.2.t") }), h("p", { text: t("checks.2.b") })]),
          h("article", {}, [h("h3", { text: t("checks.3.t") }), h("p", { text: t("checks.3.b") })]),
          h("article", { class: "is-off" }, [h("h3", { text: t("checks.off.t") }), h("p", { text: t("checks.off.b") })]),
        ]),
      ]),
    ]),
    h("section", { class: "section", id: "honesty" }, [
      h("div", { class: "wrap honesty" }, [
        h("h2", { text: t("honesty.title") }),
        h(
          "ol",
          {},
          [t("honesty.1"), t("honesty.2"), t("honesty.3"), t("honesty.4")].map((item) => h("li", { text: item })),
        ),
        h("p", { text: t("method.keyword") }),
      ]),
    ]),
    h("section", { class: "section", id: "limits" }, [
      h("div", { class: "wrap narrow" }, [
        h("h2", { text: t("limits.title") }),
        h("p", { text: t("limits.body") }),
      ]),
    ]),
    h("section", { class: "section", id: "pricing" }, [
      h("div", { class: "wrap" }, [
        h("p", { class: "kicker", text: "03" }),
        h("h2", { text: t("price.title") }),
        h("p", { class: "lede", text: t("price.lede") }),
        priceHost,
        h("p", { class: "support-note", text: t("price.support") }),
        h("p", { id: "pay-live", class: "live", role: "status" }),
      ]),
    ]),
    h("section", { class: "section", id: "bounds" }, [
      h("div", { class: "wrap" }, [
        h("p", { class: "kicker", text: "04" }),
        h("h2", { text: t("bounds.title") }),
        h(
          "ul",
          { class: "bound-list" },
          [t("bounds.1"), t("bounds.2"), t("bounds.3"), t("bounds.4")].map((item) => h("li", { text: item })),
        ),
      ]),
    ]),
    h("section", { class: "section founder", id: "founder" }, [
      h("div", { class: "wrap narrow" }, [
        h("p", { class: "kicker", text: t("founder.kicker") }),
        h("p", { class: "founder-name", text: "Flora Huang" }),
        h("p", { class: "founder-bio", text: t("founder.bio") }),
        h("p", { text: t("founder.note") }),
      ]),
    ]),
  );
  main.dataset.view = "home";
  main.dataset.ready = "1";
}
