import { h } from "./dom.js";

// 75s landscape walkthrough. Click to play (native controls), poster first,
// metadata only so the page stays light; 16:9 box scales with the column.
export function renderDemoVideo(t, lang) {
  const code = lang === "en" ? "en" : lang === "tw" ? "tw" : "zh";
  return h("figure", { class: "demo-video" }, [
    h("video", {
      class: "demo-video-el",
      controls: true,
      preload: "metadata",
      playsinline: true,
      poster: `/video/demo-${code}-poster.jpg`,
      width: "1920",
      height: "1080",
      "aria-label": t("demo.aria"),
    }, [
      h("source", { src: `/video/demo-${code}.mp4`, type: "video/mp4" }),
    ]),
    h("figcaption", { class: "demo-video-cap", text: t("demo.caption") }),
  ]);
}
