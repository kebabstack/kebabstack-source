import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { writeSocial } from "./social.mjs";
import { guides } from "./guides.mjs";
import { content, versions, source, revision, manual } from "./content.mjs";

const firstRun = manual + "START_HERE.md";
const previewCommands = [`git clone ${source}.git`, "cd kebabstack-source", "npm start"].join("\n");
import { renderScenario } from "./scenarios.mjs";
import { renderOperations } from "./operations.mjs";
const palette = JSON.parse(
  await readFile(new URL("../../design/tokens.json", import.meta.url), "utf8"),
);
const suiteBrand = JSON.parse(
  await readFile(
    new URL("../../design/brand/registry.json", import.meta.url),
    "utf8",
  ),
);

const root = fileURLToPath(new URL("../", import.meta.url));
const out = path.join(root, "dist");
const { version } = JSON.parse(
  await readFile(path.join(root, "package.json"), "utf8"),
);
const esc = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ],
  );
const lines = (value) => esc(value).replaceAll("\n", "<br>");
const brand = JSON.parse(
  await readFile(
    new URL("../../design/logos/registry.json", import.meta.url),
    "utf8",
  ),
);
const paths = {
  ...Object.fromEntries(
    Object.values(brand.apps).map((app) => [app.symbol, app.path]),
  ),
  arrow: "M5 12h14m-6-6 6 6-6 6",
  copy: "M9 8h12v13H9zM15 8V3H3v13h6",
  theme: "M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18Zm0 0v18m3-17v16m3-14v12",
  check: "m5 12 4 4L19 6",
  download: "M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5",
  grid: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  server: "M3 3h18v7H3zM3 14h18v7H3zM7 6.5h.01M7 17.5h.01",
  browser: "M3 4h18v16H3zM3 9h18M6 6.5h.01M9 6.5h.01",
  plus: "M12 5v14M5 12h14",
  menu: "M4 6h16M4 12h16M4 18h16",
};
const icon = (name, cls = "") =>
  `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name] || paths.grid}"/></svg>`;
const logo = () =>
  '<span class="brand-mark" aria-hidden="true"><svg viewBox="' +
  suiteBrand.viewBox +
  '">' +
  suiteBrand.geometry +
  '</svg></span><span>kebab<span class="brand-hyphen">-</span>stack</span>';
const arrow = icon("arrow");
const hrefs = ["#stack", "#engine", "#build", "#start", "#guides"];

const github =
  '<svg class="icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .7a11.6 11.6 0 0 0-3.68 22.61c.58.1.79-.25.79-.56v-2.17c-3.23.7-3.91-1.37-3.91-1.37-.53-1.34-1.29-1.7-1.29-1.7-1.05-.72.08-.7.08-.7 1.17.08 1.79 1.2 1.79 1.2 1.03 1.78 2.72 1.26 3.38.97.1-.75.4-1.26.73-1.56-2.58-.29-5.29-1.29-5.29-5.74 0-1.27.46-2.31 1.2-3.12-.12-.3-.52-1.48.12-3.07 0 0 .98-.32 3.2 1.19A11.4 11.4 0 0 1 12 6.29c.99 0 1.98.13 2.9.39 2.22-1.51 3.19-1.19 3.19-1.19.64 1.59.24 2.77.12 3.07a4.52 4.52 0 0 1 1.2 3.12c0 4.46-2.72 5.44-5.3 5.73.41.36.78 1.07.78 2.16v3.18c0 .31.21.67.8.56A11.6 11.6 0 0 0 12 .7Z"/></svg>';
const outLink = (url, label) =>
  `<a class="text-link external" href="${url}">${esc(label)} ${arrow}</a>`;
const help = "https://opencloud.org/help/";
// One request, an app with its own state, and replicated execution on a subnet.
// The illustrations are conceptual, not a prescribed node count or network layout.
function drawing(i) {
  const node = (x, y) => `<g transform="translate(${x} ${y})">
    <path class="plane" d="M-23 0 0-12 23 0 23 13 0 25-23 13Z"/>
    <path d="M-23 0 0 12 23 0M0 12v13M6 15l11-6"/>
    <circle class="light" cx="-15" cy="10" r="2"/>
  </g>`;
  const diagrams = [
    `<g transform="matrix(1 -.25 0 1 20 45)">
       <rect x="0" y="0" width="120" height="80" rx="5" class="plane"/>
       <path d="M0 15h120M25 15v65M7 26h10m-10 9h8M7 44h12M35 30h46M35 42h66M35 54h35"/>
       <circle class="light" cx="10" cy="8" r="2"/><circle cx="18" cy="8" r="1"/>
       <rect x="68" y="47" width="76" height="46" rx="4" class="plane"/>
       <path d="M83 58h34M83 67h49M83 76h20"/><circle class="light" cx="132" cy="57" r="3"/>
    </g>`,
    `<g transform="translate(93 21)">
      ${[57, 30, 3]
        .map(
          (
            y,
            j,
          ) => `<g transform="translate(0 ${y})"><path class="plane" d="M-48 10a48 15 0 0 1 96 0v20a48 15 0 0 1-96 0Z"/>
      <ellipse class="${j === 1 ? "light" : ""}" rx="48" ry="15" cy="10"/>
      <path d="M-39 28l9 4m4 1 7 1"/><circle class="light" cx="34" cy="31" r="2"/></g>`,
        )
        .join("")}
    </g>`,
    `<path stroke-dasharray="4 4" d="M94 30 28 66 94 104 159 66ZM28 66h131M94 30v74"/>
    ${node(94, 22)}${node(28, 58)}${node(159, 58)}${node(94, 94)}
    <circle class="light" cx="94" cy="66" r="4"/>`,
  ];
  return `<div class="drawing" aria-hidden="true"><svg viewBox="0 0 186 132" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.5">${diagrams[i]}</svg><span>0${i + 1}</span></div>`;
}

function homeBody(lang) {
  const t = (de, en) => (lang === "de" ? de : en);
  const c = content[lang];
  const steps = [
    [
      "Kebabstack",
      t(
        "Dein Team meldet sich im Hub an. Desk bearbeitet ein Ticket und zeigt die Geräte aus Assets, soweit die Rolle das erlaubt.",
        "Your team signs in through Hub. Desk handles a ticket and shows the equipment from Assets that the user is allowed to see.",
      ),
      manual + "docs/APP-PERMISSIONS.md",
      t("Rollen im Hub", "Hub roles"),
    ],
    [
      "Canister",
      t(
        "Ein Canister ist ein Programm mit eigenem Speicher. So kann Desk ein Ticket über ein kompatibles Update hinweg behalten. Das Team muss Datenmigrationen testen.",
        "A canister is a program with its own storage. Desk can keep a ticket through a compatible upgrade. The team still needs to test data migrations.",
      ),
      "https://docs.internetcomputer.org/concepts/canisters/",
      t("Canister auf ICP", "Canisters on ICP"),
    ],
    [
      "Cloud Engine",
      t(
        "Du wählst die Knoten. Der Internet Computer verbindet sie zu einem eigenen Subnetz. Die Engine bezahlt Miete und Nutzung aus ihrem Guthaben.",
        "You choose the nodes. The Internet Computer joins them into a dedicated subnet. Rental and usage come out of the engine balance.",
      ),
      help + "engines-what-is-a-cloud-engine",
      t("Open Cloud erklärt", "Open Cloud guide"),
    ],
  ];
  const docs = [
    [manual + "sdk/README.md", "SDK"],
    [
      manual + "docs/agent/onboard-app.md",
      t("Eigene App anbinden", "Connect an app"),
    ],
    [manual + "docs/OPERATIONS.md", t("Betrieb", "Operations")],
  ];
  return `
  <div class="hero-band"><section class="hero shell">
    <div class="hero-copy">
      <p class="eyebrow"><span class="signal"></span>Open source <span class="slash">/</span> Public Alpha</p>
      <h1>${esc(c.hero[0])} <em>${esc(c.hero[1])}</em></h1>
      <p class="hero-intro">${esc(c.intro)}</p>
      <div class="hero-buttons">
        <a class="button button-primary" href="#stack">${c.heroPrimary} ${arrow}</a>
        <a class="button outline" href="${source}">${github} ${c.heroSecondary}</a>
      </div>
    </div>
    <div class="diagram">
      <img width="1440" height="1368" src="/stack.webp" alt="" fetchpriority="high">
      <svg class="traces" viewBox="0 0 650 540" fill="none" aria-hidden="true">
        <path d="M494 124 538 80H641M151 297 106 342H8M458 437 490 469H641"/>
        <circle cx="494" cy="124" r="4"/><circle cx="151" cy="297" r="4"/><circle cx="458" cy="437" r="4"/>
      </svg>
      <a class="top-layer" href="#stack">Apps</a>
      <a class="mid-layer" href="#app-hub">Hub</a>
      <a class="base-layer" href="#engine">Cloud Engine</a>
    </div>
  </section></div>
  <section class="shell" id="stack" aria-labelledby="tour">
    <h2 id="tour" class="sr-only">${esc(c.explorerLabel)}</h2>
    ${explorer(c)}
    <div class="also"><details>
      <summary>${t("Weitere Tools im Projekt", "More tools in the project")} ${icon("plus")}</summary>
      <div class="supporting-grid">${c.supporting.map(([name, mark, desc]) => `<div><h3>${icon(mark)}${name}</h3><p>${esc(desc)}</p></div>`).join("")}</div>
    </details><a class="text-link" href="#operations">${t("Zum Operations-Dashboard", "View the operations dashboard")} ${arrow}</a></div>
  </section>
  <section class="engine-section" id="engine"><div class="shell section">
    <p class="eyebrow">Open Cloud &nbsp;/&nbsp; ICP</p>
    <h2>${t("Wo läuft mein Ticket?", "Where does my ticket live?")}</h2>
    <div class="layers">${steps
      .map(
        ([title, desc, url, label], i) => `<article>
      ${drawing(i)}
      <h3>${title}</h3><p>${esc(desc)}</p>${outLink(url, label)}</article>`,
      )
      .join("")}</div>
    <div id="benefits">
      <details><summary>${t("Wer hat die Kontrolle?", "Who has control?")} ${icon("plus")}</summary>
        <p>${esc(c.engineNote)} ${t("Der Engine-Owner kann auch geschützte Canister verwalten. Diese Befugnis geht über die Rollen in den Apps hinaus.", "The engine owner can manage even protected canisters. This authority extends beyond roles in the apps.")}</p>
        ${outLink(help + "canisters-protect", t("Schutz und Eigentümerrechte", "Protection and owner rights"))}
      </details>
      <details><summary>${c.costHeading} ${icon("plus")}</summary><p><strong>${c.costParts.join(" + ")}</strong></p><p>${esc(c.costNote)}</p>
      ${outLink("https://opencloud.org/", "Open Cloud")}</details>
    </div>
  </div></section>
  <section class="shell section dev" id="build">
    <div>
      <p class="eyebrow">${t("Für Entwickler", "For developers")} &nbsp;/&nbsp; MIT</p>
      <h2>${t("Bau deine eigene App.", "Build your own app.")}</h2>
      <p>${t("Nimm das Beispiel im SDK als Ausgangspunkt. Binde die Anmeldung und Navigation des Hubs ein und lege fest, welche Rolle welche Daten ändern darf.", "Start with the SDK example. Connect Hub sign-in and navigation, then define which roles can change each record.")} ${esc(c.buildNote)}</p>
      <div class="resources">${docs.map((args) => outLink(...args)).join("")}</div>
    </div>
    <div class="repo">
      <a class="repo-title" href="${source}">${github} kebabstack-source ${arrow}</a>
      <p class="first-run-link">${outLink(firstRun, c.firstRun)}</p>
      <p class="tiny-label">${t("Neu im öffentlichen Code", "New in the public source")}</p>
      ${outLink(manual + "docs/OPENTEAM.md", t("Hub · Anmeldung mit OpenTeam", "Hub · Sign in with OpenTeam"))}
      ${outLink(manual + "desk/INSTALL.md#open-messaging-support-channel", t("Desk · Support in Open Messaging", "Desk · Support in Open Messaging"))}
      <a class="commit" href="${source}/tree/${revision}">${t("Geprüfter Stand", "Reviewed source")} &nbsp; ${revision.slice(0, 7)} &nbsp; ↗</a>
    </div>
  </section>
  ${renderOperations(lang, icon, esc)}
  <section class="pilot" id="start"><div class="shell section split">
    <div class="roadmap">
      <p class="eyebrow">Public Alpha</p>
      <h2>${c.localTitle}</h2>
      <p>${esc(c.localIntro)}</p>
      <div class="snippet"><code id="clone">${esc(previewCommands)}</code><button type="button" hidden data-copy aria-label="${t("Befehle kopieren", "Copy commands")}">${icon("copy")}</button></div>
      <span role="status" class="copy-message"></span>
      <p>${esc(c.localNext)}</p>
      ${outLink(firstRun, c.firstRun)}
      <p class="preview-scope">${esc(c.roadmap[1][1])}</p>
    </div>
    <div class="pilot-steps">
      <p class="eyebrow">Open Cloud</p>
      <h2>${t("Dein erster Pilot.", "Your first pilot.")}</h2>
      <p>${esc(c.roadmap[0][1])}</p>
      <ol>${c.pilot.map(([name, desc], i) => `<li><label><input type="checkbox"><span><strong>0${i + 1} &nbsp; ${name}</strong>${esc(desc)}</span></label></li>`).join("")}</ol>
      <div class="progress"><span role="status" data-progress></span><a class="text-link" download href="/pilot-${lang}.md">${icon("download")} ${c.downloadPilot}</a></div>
      <div class="pilot-links"><a class="button button-primary" href="${manual}docs/INSTALL.md">${t("Installationsanleitung", "Installation guide")} ${arrow}</a>
      ${outLink(manual + "docs/GAPS.md", t("Bekannte Grenzen", "Known limitations"))}</div>
    </div>
  </div></section>
  <section id="guides" class="shell section guides-home"><p class="eyebrow">${t("Leitfäden", "Guides")}</p>
    <h2>${t("Was du im Pilot prüfen kannst.", "What to test in your pilot.")}</h2>${guideCards(lang)}
  </section>
  <section id="faq" class="shell section split faq"><h2>${c.faqTitle}</h2>
    <div class="faq-list">${c.faq.map(([q, a]) => `<details><summary>${esc(q)} ${icon("plus")}</summary><p>${esc(a)}</p></details>`).join("")}</div>
  </section>`;
}

function explorer(c) {
  const lang = c === content.de ? "de" : "en";
  return `<div class="app-explorer" data-explorer><nav class="app-tabs" aria-label="${esc(c.explorerLabel)}">${c.modules.map((m) => `<a class="app-tab" id="tab-${m.id}" href="#app-${m.id}">${icon(m.icon)}<span>${esc(m.name)}${m.tabStatus ? `<small class="tab-status">${esc(m.tabStatus)}</small>` : ""}</span></a>`).join("")}</nav>${c.modules.map((m) => `<article class="module-panel" id="app-${m.id}"><div class="module-copy"><p class="app-category">${icon(m.icon)} ${esc(m.name)} <span>/ ${esc(m.category)}</span></p><h3>${esc(m.title)}</h3><p>${esc(m.text)}</p><ul class="feature-list">${m.features.map((f) => `<li>${icon(m.planned ? "plus" : "check")}${esc(f)}</li>`).join("")}</ul><span class="alpha-label${m.planned ? " status-planned" : ""}">${esc(m.status || `ALPHA · ${m.name} ${versions[m.id]}`)}</span><p class="module-boundary">${esc(m.note)}</p>${guides.some((g) => g.app === m.id) ? `<a class="text-link" href="${guides.find((g) => g.app === m.id)[lang].path}">${esc(guides.find((g) => g.app === m.id)[lang].label)} ${arrow}</a>` : ""}</div><figure class="module-preview">${renderScenario(m.id, lang, icon, esc)}<figcaption>${esc(m.illustration || c.illustration)}</figcaption></figure></article>`).join("")}</div>`;
}

const origin = "https://kebabstack.dev";
const guideCards = (lang, except = "") =>
  `<div class="guide-links">${guides
    .filter((g) => g.id !== except)
    .map(
      (g) =>
        `<a class="guide-link" href="${g[lang].path}">${icon(brand.apps[g.app].symbol)}<span><strong>${esc(g[lang].label)}</strong><span>${esc(g[lang].heading)}</span></span>${arrow}</a>`,
    )
    .join("")}</div>`;
function guideBody(lang, guide) {
  const g = guide[lang],
    de = lang === "de",
    home = de ? "/" : "/en/";
  return `<div class="shell guide-layout"><nav class="breadcrumbs" aria-label="${de ? "Brotkrümelnavigation" : "Breadcrumb"}" itemscope itemtype="https://schema.org/BreadcrumbList"><span itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem"><a itemprop="item" href="${home}"><span itemprop="name">Kebabstack</span></a><meta itemprop="position" content="1"></span><span aria-hidden="true">/</span><span itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem"><span itemprop="name" aria-current="page">${esc(g.label)}</span><meta itemprop="item" content="${origin + g.path}"><meta itemprop="position" content="2"></span></nav>
  <article class="guide-article" itemscope itemtype="https://schema.org/SoftwareApplication"><meta itemprop="name" content="${guide.id === "analytics" ? "Kebabstack Crumbs" : "Kebabstack"}"><meta itemprop="applicationCategory" content="BusinessApplication"><meta itemprop="operatingSystem" content="Web browser"><link itemprop="license" href="https://kebabstack.dev/LICENSE.txt"><link itemprop="url" href="${origin + g.path}">
  <header class="guide-heading"><p class="eyebrow">${icon(brand.apps[guide.app].symbol)} ${esc(g.label)} · Alpha</p><h1>${esc(g.heading)}</h1><p class="guide-intro" itemprop="description">${esc(g.intro)}</p></header>
  ${g.sections.map(([heading, text]) => `<section class="guide-section"><h2>${esc(heading)}</h2><p>${esc(text)}</p></section>`).join("")}
  <section class="guide-decision"><h2>${esc(g.decision)}</h2><p>${esc(g.decisionText)}</p><a class="button button-primary" href="${home}#app-${guide.app}">${esc(g.next)} ${arrow}</a></section>
  <p class="guide-status">${de ? "Public Alpha · MIT-Lizenz" : "Public alpha · MIT licence"} · <a href="${home}#start">${de ? "Lokal testen" : "Try locally"} →</a></p></article>
  <aside class="guide-related"><h2>${de ? "Weiterlesen" : "Keep exploring"}</h2>${guideCards(lang, guide.id)}</aside></div>`;
}

function page(lang, guide = null) {
  const c = content[lang];
  const home = lang === "de" ? "/" : "/en/";
  const alternate = guide
    ? guide[lang === "de" ? "en" : "de"].path
    : lang === "de"
      ? "/en/"
      : "/";
  const urlPath = guide ? guide[lang].path : home;
  const title = guide ? guide[lang].title : c.title,
    description = guide ? guide[lang].description : c.description;
  const languagePath = (l) =>
    guide ? guide[l].path : l === "de" ? "/" : "/en/";
  const navPrefix = guide ? home : "";
  const mobileLinks = [...c.nav, lang === "de" ? "Leitfäden" : "Guides"]
    .map(
      (link, i) =>
        `<a href="${navPrefix}${hrefs[i]}">${esc(link)} ${arrow}</a>`,
    )
    .join("");
  const mobileMenu = `<details class="site-menu">
    <summary class="menu-toggle" aria-controls="mobile-nav"><span class="sr-only">${esc(c.menu)}</span>${icon("menu")}</summary>
    <nav class="mobile-nav" id="mobile-nav" aria-label="${lang === "de" ? "Mobile Navigation" : "Mobile navigation"}">
      <div class="shell">${mobileLinks}
        <label class="mobile-theme" hidden><span>${esc(c.theme)}</span>
          <select data-theme-choice aria-label="${esc(c.theme)}">${["system", "light", "dark"].map((v, i) => `<option value="${v}">${esc(c.themeOptions[i])}</option>`).join("")}</select>
        </label>
      </div>
    </nav>
  </details>`;
  return `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="theme-color" media="(prefers-color-scheme: light)" content="${esc(palette.light.bg)}"><meta name="theme-color" media="(prefers-color-scheme: dark)" content="${esc(palette.dark.bg)}"><title>${esc(title)}</title><meta name="description" content="${esc(description)}"><meta property="og:type" content="website"><meta property="og:site_name" content="kebabstack"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="https://kebabstack.dev${urlPath}"><meta property="og:locale" content="${lang === "de" ? "de_DE" : "en_GB"}"><meta name="robots" content="index,follow,max-image-preview:large"><meta property="og:image" content="https://kebabstack.dev/social.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Kebabstack — Your IT. Your cloud. Open-source IT suite on Open Cloud"><meta name="twitter:card" content="summary_large_image"><meta name="website-version" content="${version}"><link rel="canonical" href="https://kebabstack.dev${urlPath}"><link rel="alternate" hreflang="de" href="https://kebabstack.dev${languagePath("de")}"><link rel="alternate" hreflang="en" href="https://kebabstack.dev${languagePath("en")}"><link rel="alternate" hreflang="x-default" href="https://kebabstack.dev${languagePath("de")}"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><script src="/theme.js"></script><link rel="stylesheet" href="/tokens.css"><link rel="stylesheet" href="/theme.css"><link rel="stylesheet" href="/styles.css"><script src="/app.js" defer></script></head>
<body itemscope itemtype="https://schema.org/WebSite"><meta itemprop="name" content="Kebabstack"><link itemprop="url" href="https://kebabstack.dev/">
<a class="skip-link" href="#main">${esc(c.skip)}</a>
<header class="site-header"><div class="shell header-inner"><a class="brand" href="${home}" aria-label="kebabstack">${logo()}</a><nav class="desktop-nav" aria-label="${lang === "de" ? "Hauptnavigation" : "Main navigation"}">${c.nav
    .slice(0, 3)
    .map((n, i) => `<a href="${navPrefix}${hrefs[i]}">${esc(n)}</a>`)
    .join(
      "",
    )}<a href="${navPrefix}#guides">${lang === "de" ? "Leitfäden" : "Guides"}</a></nav><div class="header-actions"><label class="theme-control" hidden><span class="sr-only">${esc(c.theme)}</span>${icon("theme")}<select id="theme-choice" aria-label="${esc(c.theme)}">${["system", "light", "dark"].map((v, i) => `<option value="${v}">${esc(c.themeOptions[i])}</option>`).join("")}</select></label><div class="language-switch" aria-label="${lang === "de" ? "Sprache" : "Language"}"><a href="${languagePath("de")}" lang="de" hreflang="de" ${lang === "de" ? 'aria-current="page"' : ""}>DE</a><span>/</span><a href="${languagePath("en")}" lang="en" hreflang="en" ${lang === "en" ? 'aria-current="page"' : ""}>EN</a></div><a class="button button-small button-dark header-cta" href="${navPrefix}#start">${esc(c.nav[3])} ${arrow}</a>${mobileMenu}</div></div></header>
<main id="main">${guide ? guideBody(lang, guide) : homeBody(lang)}
</main><footer class="site-footer shell"><div class="footer-top"><a class="brand" href="${home}" aria-label="kebabstack">${logo()}</a><p>${esc(c.footerTag)}</p><a class="footer-language" href="${alternate}" hreflang="${lang === "de" ? "en" : "de"}" lang="${lang === "de" ? "en" : "de"}">${lang === "de" ? "Read in English" : "Auf Deutsch lesen"} ↗</a></div><div class="footer-bottom"><span>© 2026 kebabstack contributors</span><span>${esc(c.footerStatus)}</span><a href="https://github.com/kebabstack/kebabstack-source">GitHub</a><a href="/LICENSE.txt">${esc(c.footerLicense)}</a><a href="/CHANGELOG.txt">${esc(c.footerVersion)} ${version}</a></div><p class="privacy-note">${esc(c.footerPrivacy)}</p></footer>
</body></html>`;
}

await rm(out, { recursive: true, force: true });
await mkdir(path.join(out, "en"), { recursive: true });
await cp(path.join(root, "public"), out, { recursive: true });
await writeSocial(new URL("../dist/", import.meta.url));
await cp(
  path.join(root, "../hub/dist/tokens.css"),
  path.join(out, "tokens.css"),
);
// System theme inherits the exact dark token declarations, never a second palette.
const runtime = await readFile(path.join(out, "tokens.css"), "utf8");
const light = runtime.match(/:root \{([\s\S]*?)\n\}/)[1];
const dark = runtime.match(/\[data-theme="dark"\] \{([\s\S]*?)\n\}/)[1];
await writeFile(
  path.join(out, "theme.css"),
  '@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) {' +
    dark +
    "\n} }\n@media print { :root, [data-theme=dark] {" +
    light +
    "\n} }\n",
);
for (const lang of ["de", "en"]) {
  await writeFile(
    path.join(out, lang === "de" ? "index.html" : "en/index.html"),
    page(lang),
  );
  for (const guide of guides) {
    const destination = path.join(out, guide[lang].path);
    await mkdir(destination, { recursive: true });
    await writeFile(path.join(destination, "index.html"), page(lang, guide));
  }
  const c = content[lang];
  const checklist = `# kebabstack — ${lang === "de" ? "Pilot-Checkliste" : "Pilot checklist"}\n\n## ${c.localTitle}\n\n${c.localIntro}\n\n~~~sh\n${previewCommands}\n~~~\n\n${c.localNext}\n\n[${c.firstRun}](${firstRun})\n\n## Open Cloud\n\n${c.roadmap.map((r) => `**${r[0]}** — ${r[1]}`).join("\n\n")}\n\n${c.pilot.map((p) => `## ${p[0]}\n\n- [ ] ${p[1]}`).join("\n\n")}\n\n## ${c.costHeading}\n\n${c.costParts.join(" + ")}\n\n${c.costNote}\n\n${c.engineNote}\n\n${c.buildNote}\n\n${manual}docs/INSTALL.md\n\n${manual}docs/GAPS.md\n\nhttps://kebabstack.dev${lang === "en" ? "/en/" : "/"}\n`;
  await writeFile(path.join(out, `pilot-${lang}.md`), checklist);
}
await cp(path.join(root, "../LICENSE"), path.join(out, "LICENSE.txt"));
await cp(path.join(root, "CHANGELOG.md"), path.join(out, "CHANGELOG.txt"));
await writeFile(
  path.join(out, "robots.txt"),
  "User-agent: *\nAllow: /\nSitemap: https://kebabstack.dev/sitemap.xml\n",
);
await writeFile(
  path.join(out, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${[{ de: { path: "/" }, en: { path: "/en/" } }, ...guides].map((g) => ["de", "en"].map((lang) => `<url><loc>${origin + g[lang].path}</loc>${["de", "en", "x-default"].map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${origin + g[l === "x-default" ? "de" : l].path}"/>`).join("")}</url>`).join("")).join("")}</urlset>\n`,
);
await writeFile(
  path.join(out, "404.html"),
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>404 · kebabstack</title><link rel="icon" href="/favicon.svg"><script src="/theme.js"></script><link rel="stylesheet" href="/tokens.css"><link rel="stylesheet" href="/theme.css"><link rel="stylesheet" href="/styles.css"></head><body><main class="not-found shell"><a class="brand" href="/">${logo()}</a><p class="eyebrow">404</p><h1>Nothing on this skewer.</h1><p>${content.de.notFound} / ${content.en.notFound}</p><a class="button button-primary" href="/">${content.de.backHome} ${arrow}</a><a class="text-link" href="/en/">${content.en.backHome} ↗</a></main></body></html>`,
);
console.log(`Built kebabstack website ${version}: 8 bilingual pages → dist/`);
