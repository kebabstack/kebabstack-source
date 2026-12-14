import { readFile, writeFile } from "node:fs/promises";
import { Resvg } from "@resvg/resvg-js";
import { content } from "./content.mjs";

const resource = (path, encoding) =>
  readFile(new URL(path, import.meta.url), encoding);
const xml = (text) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;");

export async function writeSocial(out) {
  const brand = JSON.parse(
    await resource("../../design/brand/registry.json", "utf8"),
  );
  const { light: t } = JSON.parse(
    await resource("../../design/tokens.json", "utf8"),
  );
  // The pinned resvg renderer needs a PNG copy of the transparent WebP hero.
  const stack = await resource("./stack-social.png", "base64");
  const { colors, lockup } = brand;
  const [first, last] = brand.wordmark.split("-");
  const [headline, emphasis] = content.en.hero.map(xml);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1200" height="630" viewBox="0 0 1200 630">
    <defs>
      <pattern id="grid" width="112" height="64" patternUnits="userSpaceOnUse">
        <path d="M0 0 112 64M0 64 112 0" stroke="${t.control}" stroke-opacity=".25" fill="none"/>
      </pattern>
      <linearGradient id="veil">
        <stop stop-color="${t.bg}"/>
        <stop offset=".39" stop-color="${t.bg}"/>
        <stop offset=".74" stop-color="${t.bg}" stop-opacity="0"/>
      </linearGradient>
      <radialGradient id="shadow">
        <stop stop-color="${t.ink}" stop-opacity=".28"/>
        <stop offset="1" stop-color="${t.ink}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="1200" height="630" fill="${t.bg}"/>
    <rect width="1200" height="630" fill="url(#grid)"/>
    <rect width="1200" height="630" fill="url(#veil)"/>
    <path d="M664 64h16m-8-8v16m440 504h16m-8-8v16" stroke="${t.control}" stroke-width="2"/>
    <ellipse cx="874" cy="548" rx="272" ry="49" fill="url(#shadow)"/>
    <image x="568" y="23" width="610" height="580" xlink:href="data:image/png;base64,${stack}"/>
    <g transform="translate(58 46) scale(1.55)" color="${colors.ink}">
      <svg width="${lockup.markBoxWidth}" height="${lockup.markBoxHeight}" viewBox="${brand.viewBox}">${brand.geometry}</svg>
      <text x="${lockup.markBoxWidth + lockup.gap}" y="25" font-family="${lockup.font.replaceAll('"', "'")}" font-size="${lockup.fontSize}" font-weight="${lockup.weight}" letter-spacing="${lockup.letterSpacing}" fill="${colors.ink}">${first}<tspan fill="${colors.hyphen}">-</tspan>${last}</text>
    </g>
    <g font-family="Inter, Helvetica, Arial, Liberation Sans, sans-serif">
      <path d="M66 180h35" stroke="${t.focus}" stroke-width="4"/>
      <text x="118" y="187" letter-spacing="1.5" font-size="17" font-weight="600" fill="${t.secondary}">OPEN-SOURCE IT SUITE · PUBLIC ALPHA</text>
      <text x="60" y="295" letter-spacing="-6" font-size="115" font-weight="700" fill="${t.ink}">${headline}</text>
      <text x="58" y="397" letter-spacing="-5" font-family="Georgia, Liberation Serif, Times New Roman, serif" font-size="106" font-style="italic" fill="${t.accent}">${emphasis}</text>
      <text x="66" y="467" font-size="28" letter-spacing="-.6" fill="${t.secondary}">Open Cloud · Internet Computer</text>
      <text x="66" y="569" font-size="21" font-weight="600" fill="${t.ink}">kebabstack.dev</text>
    </g>
  </svg>`;
  await writeFile(new URL("social.png", out), new Resvg(svg).render().asPng());
}
