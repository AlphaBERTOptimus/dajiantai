import { translate } from "../products/qa-eval/present.js";
import { h } from "../ui/dom.js";

export function renderReviewPanel(evaluation, lang) {
  const t = translate(lang);
  const { review, byTag = [], total } = evaluation.summary;
  const sep = lang === "en" ? ", " : "、";
  const colon = lang === "en" ? ": " : "：";
  const wrapIds = (ids) => (lang === "en" ? ` (${ids.join(sep)})` : `（${ids.join(sep)}）`);
  const children = [h("h3", { text: t("review.title") })];
  if (!review || !review.reviewed) {
    children.push(h("p", { class: "help", text: t("review.none") }));
  } else {
    const line = (label, n, ids = []) => h("li", { text: `${label}${colon}${n}${ids.length ? wrapIds(ids) : ""}` });
    children.push(
      h("ul", { class: "review-list" }, [
        line(t("review.reviewed"), `${review.reviewed}/${total}`),
        line(t("review.agree"), review.agree),
        line(t("review.missed"), review.missed, review.missedIds),
        line(t("review.overflagged"), review.overflagged, review.overflaggedIds),
        line(t("review.undetermined"), review.undetermined),
      ]),
    );
  }
  if (byTag.some((entry) => entry.tag !== "")) {
    const severityTags = new Set(["critical", "high", "medium", "low", "严重", "嚴重", "高", "中", "低"]);
    const severityLabel = (tag) =>
      lang === "en" ? tag : { critical: lang === "tw" ? "嚴重" : "严重", high: "高", medium: "中", low: "低" }[tag] || tag;
    const tableFor = (entries, labelOf, firstKey) => {
      const head = h("tr", {}, [firstKey, "total", "fail", "pass", "pending"].map((key) => h("th", { text: t(`review.${key}`) })));
      const rows = entries.map((entry) =>
        h("tr", {}, [labelOf(entry.tag), entry.total, entry.fail, entry.pass, entry.pending].map((value) => h("td", { text: String(value) }))),
      );
      return h("div", { class: "review-table-wrap" }, [
        h("table", { class: "review-table" }, [h("thead", {}, [head]), h("tbody", {}, rows)]),
      ]);
    };
    const severity = byTag.filter((entry) => severityTags.has(entry.tag));
    const categories = byTag.filter((entry) => !severityTags.has(entry.tag));
    children.push(h("h4", { text: t("review.tagTitle") }), h("p", { class: "scroll-hint", text: t("review.scrollHint") }));
    if (severity.length) {
      children.push(h("h5", { text: t("review.severityTitle") }), tableFor(severity, severityLabel, "severityCol"));
    }
    if (categories.length) {
      children.push(
        h("h5", { text: t("review.categoryTitle") }),
        tableFor(categories, (tag) => tag || t("review.untagged"), "categoryCol"),
      );
    }
    children.push(h("p", { class: "help", text: t("review.tagNote") }));
  }
  children.push(h("p", { class: "help", text: t("review.note") }));
  return h("section", { id: "review-panel", class: "review-panel" }, children);
}
