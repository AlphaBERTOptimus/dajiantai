import { CONTACT, mailtoHref } from "../brand.js";
import { h } from "../ui/dom.js";
import { renderPricing, renderSampleCard } from "../ui/kit.js";
import { buildBoard } from "../products/qa-eval/board.js";
import { pricingTiers, translate } from "../products/qa-eval/present.js";
import { pageHref } from "../routes.js";

function pilotSection(t) {
  if (!CONTACT.email && !CONTACT.wechatQr) return null;
  const href = mailtoHref(t("pilot.mailSubject"), t("pilot.mailBody"));
  return h("section", { class: "section", id: "pilot" }, [
    h("div", { class: "wrap" }, [
      h("h2", { text: t("pilot.title") }),
      h("p", { class: "lede", text: t("pilot.lede") }),
      h("h3", { text: t("pilot.prepTitle") }),
      h("ol", { class: "pilot-prep" }, [t("pilot.prep1"), t("pilot.prep2"), t("pilot.prep3")].map((item) => h("li", { text: item }))),
      h("p", { text: t("pilot.privacy") }),
      h("div", { class: "btn-row" }, [
        href ? h("a", { class: "btn btn-gold", href, text: t("pilot.email") }) : null,
        CONTACT.wechatQr
          ? h("figure", { class: "pilot-qr" }, [
              h("img", { src: CONTACT.wechatQr, alt: t("pilot.wechatAlt"), width: "160", height: "160" }),
              h("figcaption", { text: t("pilot.wechat") }),
            ])
          : null,
      ]),
    ]),
  ]);
}

export function renderHome(main, ctx) {
  const t = translate(ctx.lang);
  const pilot = pilotSection(t);
  const priceHost = h("div");
  renderPricing(
    priceHost,
    pricingTiers(ctx.lang),
    () => {
      const live = document.getElementById("pay-live");
      if (live) live.textContent = t("price.notOpen");
    },
    t("price.planned"),
  );

  const sampleBoard = buildBoard({ evaluation: ctx.sample.v1, lang: ctx.lang, fictional: true });
  const sampleRow = sampleBoard.groups.flatMap((group) => group.records).find((row) => row.id === "R25" && row.category === "refusal_residual");
  const sampleHref = pageHref(ctx.lang, "record:R25");
  main.replaceChildren(
    h("section", { class: "hero", id: "hero" }, [
      h("div", { class: "wrap hero-grid" }, [
        h("div", { class: "hero-copy" }, [
          h("p", { class: "eyebrow", text: t("hero.eyebrow") }),
          h("p", { class: "hero-small", text: t("hero.small") }),
          h("h1", { id: "top", text: t("hero.title") }),
          h("p", { class: "lede", text: t("hero.lede") }),
          h("p", { text: t("hero.boundary") }),
          h("div", { class: "btn-row" }, [
            h("a", { class: "btn btn-gold", href: pageHref(ctx.lang, "sample"), text: t("hero.primary") }),
            h("div", { class: "upload-cta" }, [
              h("a", { class: "btn btn-line", href: pageHref(ctx.lang, "trial"), text: t("hero.secondary") }),
              h("p", { class: "limits-inline", text: t("hero.limits") }),
            ]),
          ]),
        ]),
        sampleRow
          ? renderSampleCard(
              sampleRow,
              {
                answer: t("detail.answer"),
                evidence: t("detail.evidence"),
                human: t("layer.resid.biz"),
                viewFix: t("hero.viewFix"),
                addRetest: t("hero.addRetest"),
              },
              {
                href: sampleHref,
                onRetest: () => {
                  try {
                    sessionStorage.setItem("dajiantai-retest", sampleRow.id);
                  } catch {
                    /* private mode can block storage; the link still opens the record */
                  }
                },
              },
            )
          : null,
      ]),
    ]),
    h("section", { class: "section", id: "walk" }, [
      h("div", { class: "wrap" }, [
        h("p", { class: "kicker", text: "01" }),
        h("h2", { text: t("walk.title") }),
        h("ol", { class: "walk" }, [
          h("li", {}, [h("span", { text: t("walk.beforeK") }), h("p", { text: t("walk.before") })]),
          h("li", {}, [h("span", { text: t("walk.foundK") }), h("p", { text: t("walk.found") })]),
          h("li", {}, [h("span", { text: t("walk.fixK") }), h("p", { text: t("walk.fix") })]),
          h("li", {}, [h("span", { text: t("walk.afterK") }), h("p", { text: t("walk.after") })]),
        ]),
        h("a", { class: "btn btn-dark", href: pageHref(ctx.lang, "record:R25"), text: t("walk.cta") }),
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
    h("section", { class: "section", id: "pricing" }, [
      h("div", { class: "wrap" }, [
        h("p", { class: "kicker", text: "03" }),
        h("h2", { text: t("price.title") }),
        h("p", { class: "lede", text: t("price.lede") }),
        priceHost,
        h("p", { class: "support-note", text: t("price.support") }),
        h("p", { id: "pay-live", class: "live", role: "status", text: t("price.notOpen") }),
      ]),
    ]),
    ...(pilot ? [pilot] : []),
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
  );
  main.dataset.view = "home";
  main.dataset.ready = "1";
}
