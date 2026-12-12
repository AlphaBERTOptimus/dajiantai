import { defineConfig } from "vite";
import { BRAND } from "./src/brand.js";

function brandHtml() {
  return {
    name: "brand-html",
    transformIndexHtml(html) {
      return html
        .replaceAll("__BRAND_TITLE__", BRAND.title.zh)
        .replaceAll("__BRAND_DESCRIPTION__", BRAND.description.zh)
        .replaceAll("__BRAND_NAME__", BRAND.name.zh);
    },
  };
}

export default defineConfig({
  base: "/",
  plugins: [brandHtml()],
  server: { host: "0.0.0.0", port: 5173, strictPort: true },
  preview: { host: "0.0.0.0", port: 4173, strictPort: true },
  build: { outDir: "dist", emptyOutDir: true },
});
