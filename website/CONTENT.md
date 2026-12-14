# Content evidence and maintenance

## Website 0.7.1 · 14 December 2026

The local walkthrough uses the sample Hub in `hub/test/preview-fixture.js`.
Its command, prerequisites and optional terminal checks follow `START_HERE.md`.
The Cloud Engine checklist is for a separate pilot with a real backend.

The German and English relaunch uses the public
[Kebabstack source from 14 December](https://github.com/kebabstack/kebabstack-source/tree/b508ae0dd0514184838e6cb78bed04876a305094).
The app evidence below refers to that revision. The first source review for
website 0.3.2 used `4faa5e5` on 22 September 2026. Dated notes preserve earlier
behaviour, including superseded layouts and analytics configurations.

### Suite and platform

The nine illustrated apps follow their independent changelogs. Hub 0.50.0,
Desk 0.42.1, Doku 0.2.1 (`knowledge/`), Assets 0.31.2, Trust 0.12.2,
Contracts 0.21.2, Forms 0.9.2, Watch 0.12.2 and Crumbs 0.13.1 are alpha
software. The planned Phone companion is excluded from that count. Kebabstack is an independent
project. Its documented setup starts from the MIT source in a terminal. The
Operations demonstration uses local examples from five apps and has no live
Hub session.

| Question | Evidence in the public source | Editorial boundary |
| --- | --- | --- |
| What runs on Open Cloud? | `README.md`, `docs/INSTALL.md`, `docs/POSITIONING.md`, `sdk/README.md` | Explain the Cloud Engine and ICP canisters. Count infrastructure, services and operator time separately from licence fees. Avoid promises about savings, location or confidentiality. |
| Can staff sign in with OpenTeam? | `docs/OPENTEAM.md`, `hub/CHANGELOG.md`, `docs/APP-PERMISSIONS.md` | An owner enables sign-in. Each person links an existing Hub account once. Directory import is a separate option. Hub still decides app roles. |
| How does a message become a ticket? | `desk/README.md`, `desk/INSTALL.md`, `desk/CHANGELOG.md` | One configured Open Messaging channel accepts internal support requests through a sponsored agent. Public replies can appear in the original thread. |
| Which notices go to a private conversation? | `docs/INSTALL.md` under Open Messaging direct notifications, Hub 0.50.0 and Desk 0.42.1 release notes | The owner pairs Desk and enables delivery for new personal notifications. The bot checks the recipient. Individual preferences apply. Support threads and private notices have different audiences. |
| What does checking a pilot step do? | `src/build.mjs`, `src/content.mjs`, `docs/INSTALL.md`, `docs/OPERATIONS.md` | The checklist and Markdown download help plan an evaluation. The website never provisions a Cloud Engine or installs an app. |

### Decision guides

- The permissions trial uses two accounts without global admin privileges.
  `docs/APP-PERMISSIONS.md` documents the 30-second refresh and rejection
  of directory data aged 60 seconds. Upstream changes must reach Hub first.
  `kitchen/README.md` and `vault/README.md` describe separate snapshots.
- The offboarding example follows `docs/LIFECYCLE.md` and
  `docs/HARDWARE-OFFBOARDING.md`. An open case can return to review after
  reactivation. Payment, preparation and physical handover remain distinct.
- The Crumbs guide uses `crumbs/METRICS.md` and `crumbs/PRIVACY.md`. Its
  two conversion rates use different starting steps from the same example.
  54 of 540 is 10%, while 54 of 180 is 30%. Both are based on ordered
  visitor estimates within a session. Imported Matomo daily totals cannot
  reconstruct those sessions.

## The example contract

`src/scenarios.mjs` renders the same cases in German and English. Names are
explicit example names; domains use reserved `example.com` / `.net` names.
There are no employee records, customer contacts, device serials, access tokens,
operational records, or private report requests in the public artifact.
Crumbs examples are independent of website analytics.

The scenes are simplified editorial compositions in the shared design language,
not pixel-exact replicas of every application screen. Demo controls change only
local scene visibility; they do not deactivate people, create tickets, assign
hardware, publish DNS, pay invoices or contact an integration. Without JavaScript,
all scenes remain readable in order. Phone remains a labelled planned concept.

| Example / claim | Implementation evidence | Boundary preserved in the example |
| --- | --- | --- |
| Hub central access and Operations | `docs/HUB-OPERATIONS.md`, `hub/backend/main.mo` operations snapshots, `tests/operations.test.mjs`, `tests/displays.test.mjs` | Current permitted summaries; 12 internal tickets, 48 inventory devices and 3 contract decisions are separate counts, not a health score. Trust's 2 failing devices are part of 40 enrolled devices, not proof of fleet-wide coverage. Actions belong in source tools. |
| Desk deactivation → review → offboarding | `docs/LIFECYCLE.md`, `desk/backend/main.mo` lifecycle event handling/decision methods, `tests/lifecycle.test.mjs`, `desk/test/person-context.test.mjs` | Hub must learn of a known person's change first. Existing open case reused. Account review is not an automatic departure verdict. IT confirms; cross-app context obeys source permissions. No guaranteed end-to-end timing. |
| Hardware follow-up from Desk | `docs/HARDWARE-OFFBOARDING.md`, `desk/backend/main.mo` hardware close guard, `assets/backend/main.mo`, `tests/hardware-offboarding.test.mjs` | After confirmation and configured approvals, assigned hardware is discovered. 1 of 3 items complete: dock prepared, display still being prepared, notebook sale not handed over. Unavailable sources do not count as done. |
| Assets former-employee sale | `docs/HARDWARE-OFFBOARDING.md`, `assets/README.md`, Assets sale/dealroom and handover code/tests | Outside buyer uses a private transaction link. Company account stays inactive. Paid is not handed over; preparation and physical work remain IT responsibilities. No automatic link email or device wipe claimed. |
| Trust evidence-led triage | `trust/README.md`, device/check frontend, backend osquery result handling and tests | FileVault passing, firewall currently failing, screen-lock result missing. No invented combined score, guaranteed safety, remote remediation or compliance certification. Assignment can come from Assets. |
| Contracts renewal decision | `contracts/README.md`, overview and record views, reminder/price/allocation tests | Decision on 12 Oct precedes recorded 31 Oct cancellation deadline and 1 Dec renewal. 17 of 20 allocated licenses is not observed usage. EUR 400/month is a synthetic recorded price; no currency conversion or promised saving. Actual vendor action is separate. |
| Forms submission review | `forms/README.md`, review pipeline and access tests | 14 example responses: 8 received, 3 in review, 2 accepted, 1 declined. The highlighted workshop is one of the 3 in review. Internal notes stay with authorized reviewers. |
| Watch missing CNAME target | `watch/README.md`, DNS resolver/check code and review guards | Both example resolvers report NXDOMAIN for the target. Cannot accept a missing target as healthy. Fix with DNS provider then recheck. This is not proof of takeover or measured HTTP downtime. |
| Crumbs reporting | `crumbs/README.md`, `crumbs/METRICS.md`, reporting/funnel code, `crumbs/test/`, `tests/crumbs.test.mjs` | Native collection now available, Node/SQLite optional. UTC ranges, visit counts, pageviews, bounce rate and ordered funnel estimates. No claim these are kebabstack.dev traffic, real customers or a Plausible replacement benchmark. |
| Kitchen / Vault | `kitchen/README.md`, `vault/README.md` | Verified updates through Hub after bootstrap. Per-canister snapshots, not atomic suite or off-site backups. |
| SDK / assistant / Bug | `sdk/README.md`, `docs/agent/onboard-app.md`, `kebab-mcp/README.md`, `bug/README.md` | Existing rights for assistant; operator configures providers/data flows. Bug is optional public play with opt-in profiles/leaderboards. |
| Phone companion | Reserved planned product in `design/logos/registry.json`, `docs/MARKETPLACE-ROADMAP.md` | Concept only. Native delivery infrastructure and platform permissions still required; no verified phone-paging claim. |
| MIT, costs, engine dependency | `LICENSE`, `docs/POSITIONING.md`, `docs/MARKETPLACE-ROADMAP.md`, official Cloud Engine guides | Infrastructure, external APIs, operating time and migration cost remain. No zero-operations, validated savings, location or confidentiality guarantee. |

## Analytics fixture arithmetic

The two synthetic week fixtures share one source for charts, totals and labels.
They are plausible reporting examples, not outputs collected from a real site.

| UTC period | Visits | Pageviews | Bounces | Bounce rate | Ordered funnel stages | Completion |
| --- | ---: | ---: | ---: | ---: | --- | ---: |
| 14–20 Sep 2026 | 1,200 | 1,920 | 360 | 30% | 540 → 180 → 54 | 10% |
| 07–13 Sep 2026 | 1,000 | 1,500 | 400 | 40% | 450 → 120 → 36 | 8% |

Totals sum the seven daily fixture rows. Bounce rate is bounces / visits;
funnel completion is last / first stage. Each funnel stage counts estimated
visitors reaching that step in order within one session, not visits or a separate
sum to add to traffic. Daily rotating visitor estimates are not unique people
across days. Configuring the page/event steps is required. The samples have no
GeoIP, revenue, arbitrary growth claim, imported-history merge or personal IDs.
Tests keep arithmetic, translations, accessible controls and sample labels aligned.

## Design and publication

`hub/dist/tokens.css` is copied byte-for-byte during build; system dark mode is
derived from its dark declarations. Geometry comes from `design/brand/registry.json`
and `design/logos/registry.json`. No independent palette or logo variants.
Product diagrams have readable text at 320 CSS px, labelled statuses, real links
for navigation and buttons only for working local demo interactions.

The original illustration in `public/stack.webp` comes from `art/stack.py`.
Blender reads the suite geometry from `design/brand/registry.json`. Product tabs
continue to use `design/logos/registry.json`. The rendered stack is illustrative
and implies no specific hardware, network topology or benchmark.

The public build stores the visitor’s appearance choice in the browser.
It includes no analytics tracker. Hosting access logs are separate.

Platform sources consulted for the existing deployment and rechecked where used:

- https://skills.internetcomputer.org/.well-known/skills/static-site/SKILL.md
- https://skills.internetcomputer.org/.well-known/skills/deploy-to-cloud-engine/SKILL.md
- https://skills.internetcomputer.org/.well-known/skills/cloud-engine-canisters/SKILL.md
- https://opencloud.org/

Keep public links aligned with the released repository. Preserve the
operator’s no-contact policy across both languages and downloads.

## Crumbs 0.6.0 evidence (website 0.4.0)

- Channel and AI classification: `crumbs/backend/lib/Channels.mo`, first-event visit attribution in `lib/Analytics.mo`. Recognized referring services are not AI crawlers; missing referrers remain unknown.
- Scroll goals, source/campaign revenue and saved filters: `crumbs/backend/mixins/Analytics.mo`, `mixins/Business.mo`, `crumbs/dist/business.js`. The demo's channels sum to 1,200/1,000 visits and 54/36 enquiries, matching its two reporting periods. All records are synthetic examples of supported behavior.
- Combined reporting reads only permitted websites, sums website/day estimates and does not identify people across websites.
- Search Console is an on-demand optional Google OAuth integration, not a configured production connection or automated SEO advice. Data Studio is an operator-deployed connector with an expiring read key, not a published marketplace connector.
- No claim of full Plausible/Matomo parity, automatic GDPR exemption, EU-only processing, or unbounded five-year capacity. See `crumbs/PARITY.md` before replacement decisions.

## Search decision guides (website 0.5.0)

`src/guides.mjs` renders three complete bilingual guides, linked from the homepages
and one another. Sovereign IT claims use README.md, docs/POSITIONING.md,
docs/APP-PERMISSIONS.md and docs/OPERATIONS.md. Offboarding uses docs/LIFECYCLE.md,
docs/HARDWARE-OFFBOARDING.md and their existing integration tests. Analytics uses
crumbs/METRICS.md, PRIVACY.md, PARITY.md and the 0.6.0 verification record above.
No search volumes, customer outcomes, replacement equivalence or legal guarantees
are asserted. Public source is available; Marketplace distribution remains upcoming. SEARCH.md records
crawler policy, primary documentation and the separate operator account steps.

## OpenTeam connector (website 0.5.2)

The Hub feature list and bilingual FAQ use `docs/OPENTEAM.md`,
`hub/backend/OpenTeam.mo` and `tests/openteam.test.mjs`. Hub 0.35.0 implements
an optional read-only directory source with reviewed initial import, bounded
five-minute polling, stable member identities and the existing lifecycle path.
The local synthetic provider tests the reviewed OpenTeam 2.35.0 directory contract;
it is not an end-to-end customer pilot or OpenSaaS-wide certification. Shared
OpenSaaS login, upstream roles, groups and write-back are not claimed. Product
examples remain synthetic; no company is connected by publishing this page.

## Orthogonal persistence (website 0.5.3, reviewed 2026-09-29)

The technology section now leads with the operator outcome: no separately
operated application SQL database for the core Motoko backends. It identifies
persistence as a Motoko/ICP platform capability used by Kebabstack, not an
exclusive invention or a promise that other products lose data.

| Public statement | Evidence | Boundary |
| --- | --- | --- |
| Core application data is stored in the canister | `persistent actor` in `hub/backend/main.mo`, `desk/backend/main.mo`, `assets/backend/main.mo`, `contracts/backend/main.mo`; root README | External services and the optional Crumbs Node collector can have their own storage. This does not describe every dependency as database-free. |
| Compatible upgrades retain persistent application state | [Motoko persistence](https://docs.internetcomputer.org/languages/motoko/fundamentals/actors/data-persistence/) and [orthogonal persistence](https://docs.internetcomputer.org/languages/motoko/fundamentals/actors/orthogonal-persistence/); module `.most` contracts and `tools/check-all.py` | Persistent state, not transient caches or every arbitrary variable. Schema compatibility and explicit migrations still matter. No zero-downtime or unconditional data-loss guarantee. |
| Kebabstack snapshots before updating, then verifies | `kitchen/backend/main.mo` update job: backend/frontend snapshot, `wasm_memory_persistence = ?#keep`, installation verification; `kitchen/INSTALL.md`; `tests/releases.test.mjs`; populated upgrade cases in `tests/security.test.mjs` | Per-canister snapshots. No atomic suite backup, automatic safe rollback of later writes or independent off-site recovery claimed. |
| Less persistence plumbing for extensions | [Motoko orthogonal persistence](https://docs.internetcomputer.org/languages/motoko/fundamentals/actors/orthogonal-persistence/) and `sdk/example/backend/main.mo` | Business logic, access control, capacity, migrations and upgrade tests remain application responsibilities. No measured productivity or cost claim. |
| Cloud Engine / OpenCloud context | [OpenCloud](https://opencloud.org/) and [canisters](https://docs.internetcomputer.org/concepts/canisters/) | Platform dependency and infrastructure operator/location decisions remain. No confidentiality or location guarantee. |

The graphic is a labelled explanation, not telemetry or a simulated successful
customer migration. Each application has its own state; the three record labels
illustrate different core apps, not one combined database or one atomic upgrade.
All copy is rendered as static HTML in both languages, including the disclosure.
No new tracking, external media, integration or application behavior is added.

## Public contact policy (website 0.6.1)

The operator has paused public contact options on both language versions.
The shared page template omits the former navigation and footer links.
The public changelog retains the history without listing the address.

## Hub Operations spotlight (website 0.5.5)

Reviewed against integrated source `ca5d943` on 29 September 2026:
`docs/HUB-OPERATIONS.md`, `hub/dist/operations.js`, `hub/dist/displays.js`,
and the source/test references in the table above. The separate public section
uses `src/operations.mjs` and synthetic numbers, with no calls to Hub or its apps.
The Hub explorer instead explains central access, supported by
`docs/APP-PERMISSIONS.md`; this avoids presenting the dashboard twice.

- Five implemented sources only: Desk internal tickets, Trust evidence, Assets
  inventory, Contracts decisions and Watch recorded domain findings. No Crumbs,
  Forms, external customer-project statistics or historical curves are added.
- 12 tickets / 3 unassigned; 48 inventory devices / 8 in stock / 2 preparing;
  3 decisions among 24 active contracts; one alerted domain among 12. These are
  illustrative, independently scoped metrics, never added into a total score.
- Trust's mean 96/100 covers 38 fully assessed devices among 40 enrolled, with
  2 failing checks. One coherent example is 36 devices at 100 and 2 at 24.
  The remaining 2 are unverified, not counted as passing. Inventory/enrolment
  coverage differs deliberately. The figure is not a production fleet result.
- One sale is still open until physical handover, as in `operations.js`. The
  work illustration links to the existing app examples, not admin tools.
- The TV scene contains no business-action links, sale/departure follow-up or
  personal record. Owner pairing, chosen sources, 1/7/30-day expiry and central
  revocation are implemented in `displays.js` and the Hub display API. Small
  aggregate counts can still be sensitive. No instantaneous screen erasure is
  claimed; the linked operator guide states the actual timing and limits.
- Minute refresh and unavailable-source handling describe the real app. The
  public illustration is static and never simulates changing live data.

## 18 October 2026: Crumbs mode clarification

Website 0.5.6 reflects Crumbs 0.9.1: cookieless by default, optional consented
browser recognition with revocation and installation guidance. Evidence:
`crumbs/README.md`, `crumbs/dist/consent.html`, `crumbs/dist/consent.js`. This
website configured cookieless collection at that release; collection was removed
in 0.5.11.
No persistent person identification or legal-compliance guarantee is claimed.

The standalone game description is reconciled with public Bug 0.20.1 and its
reviewed optional player-name/Internet Identity flow. Company Hub sign-in is not
claimed. Evidence: public `bug/README.md` and `bug/src/player-session.js`.

Both analytics guides scope daily estimates to cookieless collection and explain
the optional consented, site-specific browser identifier (maximum 90 days). They
do not claim cross-device person identification, location or automatic legal compliance.

## Contracts Brex review (website 0.5.7)

The bilingual Contracts text describes Contracts 0.21.0: read-only card selection
per personal/teamspace, initial previous-calendar-year import, daily reconciliation,
optional AI suggestions, per-payment contract assignments and explicit guided field
confirmation. Evidence: contracts/backend/brex/, contracts/dist/brex.js and the
Brex tests in tests/security.test.mjs. Split groups require manual review of new
payments. No live banking connection, automatic term changes, payment initiation or
measured savings is demonstrated by the public website. Deployment is recorded
privately and must precede publication of this capability update.

## 20 October 2026: Crumbs 0.11.2 reconciliation

Website 0.5.8 adds bilingual analytics-guide sections grounded in `crumbs/TRAFFIC.md`, `crumbs/MATOMO.md`, `crumbs/README.md`, native traffic tests and the 0.11.2 scoped GUI review. Native lookup requires current operator-uploaded datasets; no external per-visitor lookup is implied. Location remains estimated, hosting/automation signals are not bot proof, and old events are not retroactively enriched. Matomo aggregate history stays separate; original timezone, metric availability and retention/query limits matter. Chart/list changes affect display only. These descriptions do not claim a completed tenant migration or modify the marketing site's collection configuration.

## Desk periodic completion review — 0.5.9

The bilingual Desk entry follows Desk 0.36.0 README/INSTALL and `tests/desk-slack.test.mjs`. The background sweep evaluates at most four eligible public staff comments per 15-minute batch, visiting up to 200 ticket IDs. This is automatic resolution, distinct from the existing resolved-to-closed policy. Current staff permission, revision checks and manual workflow gates apply. Later requester replies, notes or status changes require new evidence. AI may misclassify; no guarantee of complete autonomy, exact queue latency or live Slack qualification is implied. The website is a separate deployment; publish this content with or after the matching Desk capability.

## Doku — 0.5.10

The bilingual module card, overview and synthetic scenario describe Doku 0.2.0,
Hub 0.44.0 and Desk 0.37.0. Evidence: `knowledge/README.md`, `knowledge/INSTALL.md`,
`knowledge/backend/main.mo`, `tests/knowledge.test.mjs` and the Knowledge entries
in `hub/backend/` and `desk/backend/main.mo`. Manual and Desk-sourced drafts require
explicit review. External links expose one published version, not the library or
later edits. The single internal library and planned AI/images/Slack features
are stated explicitly. No automatic knowledge generation or private-space claim.

## Private static hosting — 0.5.11

The website no longer loads the Crumbs tracker or reads local analytics configuration.
The CSP allows no outbound connections, and interaction tests cover the absence of
collection calls. Product descriptions still document Crumbs as a separate app.
Apache configuration supports static hosting, HTTPS redirects and error responses.
DNS, certificate issuance and actual deployment are verified in private receipts;
source changes alone do not establish a completed migration or automatic renewal.

Dashboard profile wording (0.5.12): Hub 0.45.0 `operationsDisplayProfileCreate`, `operationsDisplayJoin`, `operationsDisplayProfileRevoke`; `docs/HUB-OPERATIONS.md`. Six-digit PIN is enrollment-only, each browser keeps its own key. Browser storage deletion still requires reconnecting.

## CrowdStrike Falcon

Desk 0.39.0 and Hub 0.47.0 provide EPP alert intake, confirmed status and closure decisions, and optional Trust screen counts. See the Desk README and docs/HUB-OPERATIONS.md. Tenant setup requires Falcon Alerts read/write access. No live customer detection or provider endorsement is claimed.

## Desk 0.40 — website 0.5.16

Desk README, INSTALL and the Slack integration tests cover requester confirmation after staff assistance, six-hour rechecks and reminders in idle Slack threads. Publish with or after Desk 0.40.


## Website 0.6.0

The application directory links the nine implemented Hub, Desk, Doku, Assets, Trust, Contracts, Forms, Watch and Crumbs examples. Separate links lead to the Operations illustration and the SDK explanation. Planned Phone stays in its labelled explorer panel. Both language versions use the existing shared registry marks and tokens. Visitors can open the mobile navigation, reach the guides and switch languages with browser scripting disabled.
