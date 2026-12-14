# Website — validation

## 0.7.1 · 14 December 2026

The public build offers the sample Hub before operator setup. The two
homepages and both pilot downloads link to the first-run guide. The
reviewed source revision is `b508ae0`. The source distribution retains
the no-tracking policy and excludes host-specific analytics configuration.

- Built eight localized pages and passed all 16 website tests, including
  sample commands, clipboard denial, local checklist state and the absence
  of analytics scripts, contact links and forms.
- Scrolled both homepages in Chrome at 1280 × 800, 800 × 820, 390 × 844,
  640 × 320 and 320 × 568. The header remained visible at the middle and
  bottom and the pages fit their viewport widths. The two guide links per
  homepage were present at every size, including 320 px without JavaScript.
  Tested the two short and medium dark layouts, app selection, mobile menu
  dismissal and pilot checkboxes with JavaScript enabled.
- This covers the locally generated public edition. No live deployment,
  real customer records, native screen readers or touch devices were tested.

## 0.7.0 · 14 December 2026

Brand & Product System 1.3.0, independent public website. The task for an
unauthenticated visitor is to trace an example request from Desk to a Cloud
Engine, evaluate alpha status and open the install guide. The previous landing
page relied on an app directory and separate technology section. No timed
user study, conversion data or production-readiness assessment is implied.

| Gate | Result and scope |
|---|---|
| Primary task, help and publication evidence | Pass. Both languages expose the app tour, source revision, documented gaps, SDK, pilot steps, printable Markdown and six translated guides. Fifteen external destinations returned 200. |
| Permissions, data and freshness | Public synthetic examples, no authenticated actions or company data. Source checked against public revision 63b873c and Open Cloud help. Server roles, canister upgrades, record permissions and operations are outside this static site. |
| Entry, feedback and errors | Direct module links, language alternates, keyboard tab selection, menu Escape and native no-script menu covered. Copy success and permission denial, reversible pilot ticks and no client-side checklist storage covered. No backend writes, automation, edits or live alerts. |
| Identity and hierarchy | Brand, runtime and 13 design tests passed. VISUAL-03 exception for the short marketing headline and section headings gives a clear reading order alongside the Blender illustration. Canonical header logo and application paths preserved. |
| Layout and navigation | 40 Chrome runs using eight paths at 1440×900, 390×844, 844×360, 320×568 (no JS) and 1280×800 (dark). Actual scrolling with fixed visual position of global navigation per NAVIGATION-06. Additional reduced-motion app deep link checks at 14 widths per language. Manual review of desktop, short, dark and mobile captures. Native screen reader, hardware touch and OS text zoom untested. |
| Public distribution | The export omits host-specific integration and tracker settings. Run `npm test` to verify the no-tracking policy, guide links, contact-free downloads and package contents. |

These measurements refer to the original relaunch. Hosted releases can have
different analytics settings. The public source includes only the illustration
and site interactions needed to evaluate the product.

To reproduce the illustration from this directory, use Blender 5.3 with
`blender -b -t 6 -P art/stack.py -- "$PWD/public/stack.webp" 1440 40`. The
social renderer requires a PNG source. On macOS run
`sips -s format png -Z 640 public/stack.webp --out src/stack-social.png`
before rebuilding. The PNG source stays outside the website export.

## 0.6.1 · 14 December 2026

Both homepages and all six guides passed keyboard and scroll checks in Chrome at
1360 × 820, 390 × 844, 844 × 360 and 320 × 568. The smallest viewport ran with
JavaScript disabled. Each narrow menu retained all four section links.
The header stayed visible on scroll. No page had horizontal overflow, an email
link, phone link, contact form or contact label. A package test also covers the
downloadable files, including the release notes.

## 0.6.0 · 18 November 2026

**Task.** A visitor chooses a product workflow or evaluates a deployment in German or English. The homepage now puts its primary action next to an application directory. The original mobile header depended on JavaScript to expose the navigation toggle.

| Check | Observed result |
| --- | --- |
| 1280 × 800, comparison with the November 17 static release | In Chrome the directory height went from 706 to 485 CSS pixels. The main action moved from y=639 to y=511 in both languages. Every implemented app link, the SDK link and the Operations link remain available. |
| Light, dark and reflow | Chrome and WebKit exercised both languages at 1280 × 800, 800 × 900, 390 × 844, 320 × 568, 640 × 400 and 844 × 360. No page-level horizontal overflow in those views. In a separate desktop check, doubling computed text sizes throughout the header and hero kept their links on screen. |
| Sticky bar and keyboard | Wheel scrolling left the top bar at y=0. Opening the narrow menu, reaching the appearance control in short windows, Escape dismissal and focus return succeeded. Choosing Assets from the directory activated the expected explorer panel. |
| Static fallback | In Chrome and WebKit at 320 × 568 with JavaScript disabled, Enter opened the menu and the first destination reached the stack section. The sovereign-IT guide and its reciprocal language switch worked in both languages. |
| Release checks | The website build rendered eight German/English pages. The website smokes exercise deep links, planned features, synthetic examples, source attribution, the tracker-free public build and packaged files. The download contains the static host files, including hidden configuration. |

The browser runs used the local static artifact. Screen-reader interaction and performance on a particular hosting account were outside these checks.


## 0.3.1 — suite-level entry, app-level examples

2026-09-22. Scoped follow-up to 0.3.0: replace the hero's duplicate Desk case
with the suite map and a stack-level primary action. Applicable design rules:
PURPOSE-01, IDENTITY-01/02, NAVIGATION-01/04/06, VISUAL-01/06,
ACCESSIBILITY-01/02 and DELIVERY-04/05.

- Hero uses canonical marks and shared runtime tokens. No new capability,
  metric, customer record, backend method or external request is introduced.
- Product links select the corresponding existing app tab and move focus into
  its panel. Pointer entry to Crumbs and keyboard entry to Desk verified in the
  browser; the SDK link is a regular anchor to the extension explanation.
- Desktop light theme and 320 px German/English reflow inspected. Mobile links
  are at least 72 px tall. Both themes remain legible; document width equals
  the viewport. The header stays at top 0 while scrolling to and from examples.
- Existing eleven website smokes, thirteen shared design checks and fourteen
  canonical logo checks pass. No suite backend/SDK/state changes.
- The earlier 0.3.0 wider app/demo coverage remains recorded below. This scoped
  review does not claim a full accessibility certification or business workflow
  retest. Deployment and exact live artifact checks are recorded privately.

## 0.3.0 — shared design and evidence-led product scenarios

2026-09-22. Preserves the previously deployed 0.2.4 navigation fix and its
release record; the foundation checkout initially contained 0.2.3.

- Pinned root and website npm dependencies installed. Website smoke suite:
  11 passing tests covering both languages, no-JavaScript content, links,
  downloadable files, CSP-compatible markup, app deep links and keyboard
  selection, menu/Escape focus, local scene controls, arithmetic, appearance,
  canonical logo geometry and byte-identical runtime tokens.
- Shared design checks: 13 tests pass; 14 canonical product marks pass the
  brand checker. No SDK, app frontend/backend or permission code changed.
- Real browser checks: every app preview at 320 px in German and 1280 px in
  English; document width equals viewport width throughout, app strips have
  equal client/scroll heights (66 px at 320), global header remains at top 0.
  Inspected 390 px analytics and 320 px Trust in light/dark themes, changed
  Desk steps and Crumbs periods, and switched language preserving the app.
- Short 640 × 360 viewport: header remains visible while scrolling; open menu
  and appearance control fit inside the screen. This checks an equivalent
  narrow layout, not native browser text-zoom or full accessibility certification.
- Content sources, illustrative records and metric definitions are recorded in
  CONTENT.md. No business records, live API requests or fabricated customer
  outcomes are published. Phone remains planned, current suite features alpha.
- This is a static website update with the existing certified-assets recipe.
  No Motoko business-state schema changed, so suite backend/security/permission
  tests are not a meaningful gate for this website-only release.

Publication receipts, the previous 0.2.4 artifact, exact 0.3.0 source/build hashes
and byte-for-byte live route checks are retained in the private deployment
record. Publication completion is reported separately after actual verification.

## 0.2.4 — app-navigation fix

2026-09-22. The local candidate was initially labelled 0.2.3. Before deployment,
read live source metadata and found the separately published 0.2.3 logo update
(`dd48db54c78aa4b3eec10acdc1c361e7ea204e49`). Preserved its website renderer
and identical shared logo registry, retained its changelog and advanced this
fix to 0.2.4. No application-suite source or deployment is changed.

- `npm ci`, `npm run build` and all seven existing smoke tests pass.
- Reproduced one pixel of vertical overflow at 792 px: the tab strip's client
  height was 67 px and its scroll height was 68 px. The active decoration
  extended below the tab, while the computed vertical overflow was `auto`.
- After the CSS fix, client and scroll heights match at 390, 792, 1280 and
  1440 px. Horizontal overflow remains available where needed; selecting Phone
  at 390 px scrolled the strip horizontally, with vertical position still zero.
- Arrow-key navigation from Phone to Crumbs works, with a visible inset focus
  outline. Reviewed the mobile rendering and restored the default viewport.
- Published with explicit user authorization from source
  `eb42cf605b21ef9da7da15f744f1885460869760`. Verified the installed Wasm hash
  and source/version metadata against the built artifact. All 14 HTTP routes
  match the local files on both kebabstack.dev and the canister hostname,
  including both languages, the real 404 response and declared security headers.
- Confirmed the live strip has no vertical overflow at 390 and 1280 px, while
  horizontal scrolling and keyboard focus still work. No browser warnings or
  errors. Kept the prior 0.2.3 artifact and new deployment receipts privately;
  existing domain configuration and other canisters remain unchanged.

## 0.2.2 — authorized production publication

2026-09-19. Published to the user's DFINITY Cloud Engine and registered
https://kebabstack.dev following explicit deployment and domain authorization.

- Deployed source `166d21a358a71a4648ddaa10415e8bb4252f9f75`; seven smoke tests
  pass. Verified the installed Wasm against the exact built artifact and read
  its private source/version metadata back from the running canister.
- Verified 14 routes at both the canister address and kebabstack.dev: 13 public
  files plus an unknown route returning the expected 404. All bodies match the
  generated files byte-for-byte; TLS hostname verification, CSP and nosniff pass.
- Domain service reports `registered`. Cloudflare has the gateway and ACME
  CNAMEs as DNS-only and exactly one canister-ID TXT record. Its previous mail
  records were retained; Universal SSL is disabled for this DNS-only zone.
- Browser-tested German/English, module selection and language switching with
  the selected app preserved on the public domain. No browser warnings/errors.
- Kept the production mapping and detailed deployment/verification receipts in
  ignored `website/.icp/` in both working copies. No operational IDs were added
  to tracked website sources. Other suite canisters were not deployed.

The following entries describe earlier local validation, before publication.

## 0.2.0

2026-09-19. Website content and explorer update only.

- `npm ci`, `npm run build` and all seven frontend/package smoke tests pass.
  Checks now cover nine modules, Desk on-call content, Crumbs collector scope,
  Phone's planned/concept labels and keyboard navigation through the new tabs.
- Browser-reviewed the Crumbs, Desk and Phone panels on desktop and at 320 px.
  Both languages select the correct panels; switching to English preserves the
  selected Phone panel. No page-wide horizontal overflow at 320 or 1280 px.
- Rebuilt the shared checkout's local preview with the reviewed website files.
  No canister deployment or DNS change was made for this content update. The
  static-site recipe is unchanged; its earlier validation is recorded below.

## 0.1.0

2026-09-19. This records local tests only; production and DNS were not changed.

- Installed pinned repository test dependencies with `npm ci`; this website's
  own lockfile has no dependencies and `npm ci` also succeeds in the module.
- Built both complete HTML pages using `npm run build`.
- Seven frontend/package smoke tests pass: both locales, static fallback,
  local links/downloads, metadata, tab selection/deep links/keyboard navigation,
  mobile menu/focus, public file allowlist, license bytes and domain declaration.
- Browser-reviewed desktop, tablet and phone layouts. Exercised module tabs,
  language switching with section preservation, mobile menu and Escape.
  Browser console reported no errors or warnings during these checks.
- Built the actual pinned `@dfinity/static-site@v0.3.3` canister using `icp` 1.4.0.
  SHA-256 of the compressed Wasm:
  `de8b914ecbaed8c3d9a66dba66a0a49b48d95691e37a64e3cd3d7c9768181b2d`.
- Deployed and repeated the deployment on an isolated local network, using a
  disposable CLI home and the local anonymous test identity. The canister's
  uploader accepted 13 assets and the response-header configuration.
- Compared served German/English pages, styles, script, domain declaration,
  pilot downloads and license byte-for-byte with the generated artifacts;
  all matched. Verified the restrictive Content-Security-Policy and an actual
  404 response for an unknown route.

No application backend, state schema, permission model, shared SDK source or
Kitchen package was changed. Motoko compiler/stable-signature checks and the
suite's backend authorization tests are therefore outside this change. These
website checks do not establish production readiness of the application suite.
