# Install desk next to your hub

**Permission model update:** requires Hub 0.31.0 or later. Before upgrading an existing app, save its policy under Hub → Permissions. After upgrading, check app enforcement there. Missing policies deny protected sign-in. Review [the central permission model and rollout](../docs/APP-PERMISSIONS.md), especially broader Admin content access in Forms and Contracts.


Prerequisite: a running kebab-stack hub (`../hub`, see `docs/INSTALL.md`)
and the same `icp` / `mops` setup. Same engine or a different one — desk
talks to the hub canister-to-canister either way.

> First run `npm ci` at the repo root and add its `node_modules/.bin` to PATH
> as in [the main install guide](../docs/INSTALL.md). Build in a separate checkout.

## 1 · Deploy (two phases)

```bash
cd desk
mops install --locked
icp deploy -e ic --subnet <SUBNET-ID>
```

Note both canister ids from the output. Then in `dist/app.js` (and the backend placeholder in `dist/support.js`):

- `__BACKEND_CANISTER_ID__` → desk **backend** canister id
- `__HUB_URL__` → your hub **frontend** URL (e.g. `https://<hub-frontend>.icp.net`)

Verify that neither file contains deployment placeholders, then deploy again:

```bash
icp deploy -e ic --subnet <SUBNET-ID>
```

## 2 · Wire desk to the hub (CLI, once)

```bash
icp canister call backend setHub '("<HUB-BACKEND-CANISTER-ID>")' -e ic
```

`setHub` seeds the default catalog. App roles are defined only in Hub (step 4); legacy local admin setters are inert.

## 3 · Register desk in the hub

Hub → **Apps** → 🍢 **Connect an app**: paste the desk **backend** canister
id → the hub reads desk's manifest (needs identity, profile, groups, roles,
notify; would like avatars, push) → keep or widen the lanes → who may use
it (everyone, or e.g. a group) → tile URL `https://<desk-frontend>.icp.net/`
(App, SSO ticket) → Connect.

Now the hub pushes deactivations to desk and desk may read the directory.
Trigger the first pull: desk → Settings → General → **Sync directory now**
(or wait up to 30 seconds).

## 4 · Configure Hub permissions

Open Hub → **Permissions**, select this app and review the effective roles. Active Hub owners/admins inherit Admin. Assign app admins and any specialist roles here; save the policy, then **Check app enforcement**. Employee access is own/shared content; Watch defaults to No access. There are no app-local administrator settings.

## 5 · Finish

- desk → Settings → General: organization name, **this desk's URL** (deep
  links in notifications), key prefix, auto-close.
- Optional: Settings → AI — any OpenAI-compatible chat endpoint or Anthropic.
- Evaluation instance: Settings → General → **Seed demo data**.

Open the hub portal → tile **desk** → you land signed in.

## Upgrades

Before every backend deploy of a live desk (append-only stable state):

```bash
moc --stable-types $(mops sources) backend/main.mo -o /tmp/desk.wasm
moc --stable-compatible backend/backend.most /tmp/desk.most     # must be silent
icp deploy -e ic --subnet <SUBNET-ID>
cp /tmp/desk.most backend/backend.most
```

Frontend-only changes: `./test/run-smoke.sh` first (jsdom, three roles), then
deploy.

## Custom domain for an existing Desk

Keep the existing canisters and Hub connector. For `desk.example.com`, add:

| Type | Name | Value |
|---|---|---|
| CNAME | `desk` | `desk.example.com.icp1.io` |
| TXT | `_canister-id.desk` | existing Desk frontend canister ID |
| CNAME | `_acme-challenge.desk` | `_acme-challenge.desk.example.com.icp2.io` |

Use **DNS only** for both CNAMEs in Cloudflare. Add the domain followed by a newline to
`dist/.well-known/ic-domains`. Preserve any other domains already listed. With the
current asset-canister recipe, merge `{ "match": ".well-known", "ignore": false }`
into the installation's `dist/.ic-assets.json5`. These installation-specific files
are ignored by Git; preserve them on subsequent manual uploads.

Publish the ownership file to the existing frontend, validate with
`GET https://icp.net/custom-domains/v1/desk.example.com/validate`, register with
`POST https://icp.net/custom-domains/v1/desk.example.com`, then check registration
and HTTPS before switching application URLs.

In Desk **Settings → General**, set **This desk's URL** to
`https://desk.example.com/` including the final slash. This sets both the canonical
origin and the destination of new ticket notifications. In the Hub, edit the
existing Desk menu entry to the same URL; retain its connector, icon and audience.
Old ticket links move to the configured origin and retain their ticket ID through
Hub sign-in. Existing sessions are per origin, so a fresh Hub sign-in is expected.
No Okta redirect URI is needed for Desk: Okta still returns to the existing Hub.

The HttpAgent must keep its IC API host (`https://icp0.io` in this build), never
`location.origin`. Slack **Events Request URLs stay on the Desk backend canister**;
the frontend domain does not host Slack intake. No Slack messages need to be sent
as a domain test.

## Customer projects

Set **Settings → General → Desk URL** to the canonical HTTPS frontend origin first. Deploy the public `support.html`, `support.js`, `support.css` and `widget.js` files with the normal frontend. The release recipe patches the backend ID in `support.js` independently; never make the public page load `app.js` or Hub sign-in.

In **Customer projects**, create a product, select its Hub group and enable public intake only when ready. For project-only handlers, use Hub Requester and add colleagues under Project & integrations → Project members. The optional Hub support-group path still requires Desk Agent. Staff permissions and directory revocations use Desk’s existing 60-second freshness lease. Project keys and private links have separate revocation controls. See [the integration guide](CUSTOMER-SUPPORT.md). Customer ticket data is included in the existing Desk backend snapshots.

## Customer privacy rollout (0.12)

Review **Customer projects → Project & integrations → Privacy & retention** before accepting customers. New projects have automatic 90-day completed / 365-day inactive retention. Existing 0.11 projects receive a persisted seven-day transition grace period. Shorter configured periods require confirmation and at least 24 hours of grace. Do not ship an empty company privacy notice: set its HTTPS URL and check the customer form.

Confirm the background check timestamp advances, exercise erasure with a test customer ticket, and verify its private link/API access disappears. Keep internal employee tickets outside this policy. Inventory earlier 0.11 Hub/Slack notifications if that prototype accepted real data; old delivered copies are not withdrawn automatically. Configure/verify snapshot rotation, explicitly remove expired snapshots, and retain current deletion journals separately. Read the full [privacy and restore procedure](CUSTOMER-SUPPORT.md#privacy-deletion-and-backups) before restoring a customer-support snapshot: regular Vault restore alone cannot guarantee erased data stays inaccessible.

The in-project **Embedding guide** and **Embed & API** section are the operator entry points. The served guide is generated from `CUSTOMER-SUPPORT.md` with `python3 desk/tools/build-customer-guide.py`; keep both versions in step.

### Upgrade to 0.13.0: customer workflows

This release adds stable side tables for project request types and per-ticket workflow
snapshots. Existing projects retain their default intake fields; old tickets remain on
standard support status handling. No existing project is seeded with sample workflows.
The refund template becomes real configuration only when an admin saves it. Upgrade
backend before frontend, publish the same tested bundle, and preserve the previous
artifact for rollback planning. The committed stable signature must remain unchanged.

Existing widget embeds and API submissions without `typeId` continue to use the default
type. New clients fetch `/schema`, choose an enabled `requestTypes` entry and submit its
ID with the current revision. Keep `customer-workflows.js` in the deployed static assets;
the in-project guide is rebuilt with `python3 desk/tools/build-customer-guide.py`.

### Upgrade to 0.14: hardware offboarding

Upgrade Hub to 0.27, Assets to 0.13 and Desk to 0.14 in one tested suite release. No directory, Lunch or role reconfiguration is needed. Existing custody and invoices are preserved; confirmed open offboardings are discovered by the background sweep. The shipped Reclaim devices task updates automatically; review custom checklist wording if it duplicates hardware tracking. Test a populated upgrade and follow the [operator workflow](../docs/HARDWARE-OFFBOARDING.md).

## Operations rollout

Publish with Hub 0.28 and the matching source releases through the tested suite update service. No new roles, directory lanes or Lunch changes are required. Existing records remain in place. See [Operations rollout and verification](../docs/HUB-OPERATIONS.md#release-and-verification).

## Upgrade candidate 0.16: on-call planning

The candidate adds an on-call side table and generated API bindings; old customer
projects, tickets, permissions and Lunch integration remain unchanged. No project
or schedule is seeded in a real deployment. Deploy the matching frontend including
`oncall.js`, `oncall-planning.js` and `oncall.css` with the backend through the normal
Kitchen bundle. Keep the committed stable baseline until compatibility and populated
upgrade checks pass. This is a local planning alpha, not an authorization to change
the live paging or payroll authority. See [ONCALL.md](ONCALL.md).

## Incident response candidate (0.17)

The local candidate adds native Hub notification queues, response escalation,
explicit incident ownership and accepted handoffs beside on-call coverage.
Responders can record actual work separately; records are unreviewed and follow
incident retention. Monitoring intake is added in the 0.18 candidate below; verified device paging
remains planned. Scoped hourly payroll reporting is added in [REPORTING.md](REPORTING.md). See [the operator workflow and limits](ONCALL.md#respond-to-an-incident).

## Alert sources candidate (0.18)

An administrator connects a source under **On-call → project → Alert sources**.
Each expiring key can only send events for that source's fixed project/service.
Test the connection while paused, enable it, then send one unique occurrence ID
with increasing event sequences. Repeats share one incident; recovery remains
separate from the team's acknowledgement and verified resolution. Copyable setup,
rotation and retry guidance is built into the source page.

Deploy `oncall-alerts.js` with the matching backend through the normal tested
Kitchen bundle. HTTP intake is on the **backend** at `/oncall/v1/sources/{id}/events`,
not the frontend/custom Desk domain. Existing sources are never seeded in a real
upgrade. The generic contract requires a server-side adapter; no direct Watch or
vendor-specific integration is claimed. See [ONCALL.md](ONCALL.md#connect-monitoring).

## Service reporting alpha (0.19.0)

Pair with Hub 0.31.0 and SDK 0.12.0; assign supplemental reporting capabilities in Hub after creating the on-call project. Requesters remain requesters. Read [REPORTING.md](REPORTING.md) before choosing rates, retention or a payroll cutover. Existing periods snapshot their rules. Use the published format-2 release and verify both Hub and Desk after upgrading.

## Desk 0.20 local candidate

Calendar and status tables are additive. Compare the candidate stable signature with
the committed baseline and upgrade populated 0.19 state. Test the actual ICP recipe
executable as well as Mops. The existing `support.js` backend patch also covers
public status: no new canister, login provider or release patch is needed.

After a separately authorized release, configure On-call → project → Status page.
It starts disabled. Follow [STATUS.md](STATUS.md) to select and review the audience.
Hub roles and Lunch are unchanged. Include the additional frontend modules in the
normal format-2 bundle with the matching backend and generated bindings. Publish
and deploy identical artifacts; do not bypass the release catalogue for this candidate.

## Regional planning and reminders candidate

Desk 0.21.0 is a local alpha on top of the 0.20 calendar/status candidate. Existing
projects and published intervals stay intact; reminders initialize disabled. Test
a populated 0.20 upgrade and a second candidate upgrade, including partial cover,
status and a payroll draft. The regional frontend requires matching generated
backend bindings. Enable reminders per project only after checking Hub notify-lane
access and the canonical Desk HTTPS URL. No Hub, SDK, Lunch or directory contract
change is required. See ONCALL.md for clock-change and notification pilot checks.

## Desk 0.22 compensation candidate

This local alpha adds stable side-state for dated rules, statement day snapshots and
separate time-credit corrections. Hub 0.30 remains unchanged. Existing 0.21 statements
keep their legacy calculation/export. Check committed stable compatibility, a populated
0.21 upgrade, a second upgrade with dated rules and the actual recipe executable.
Use `KEBAB_COMPENSATION_BASELINE=/path/to/desk-021` with
`node --test tests/oncall-compensation.test.mjs`. Then run the existing on-call,
reporting, security, central-permission and Lunch preservation checks.

Review [REPORTING.md](REPORTING.md) with payroll before activation: daily allowances
are prorated; work minimum is daily; one reporting calendar applies per project;
new CSVs separate minor currency units and whole credit minutes. Keep existing payroll
imports configured for the legacy schema until the new schema is reconciled. Dated
rules apply only to new whole-day statements; no existing draft is recalculated.
Publish/deploy only through the tested format-2 release workflow after explicit
production authorization. This candidate has not been deployed.

## Workboard upgrade

Desk 0.25.0 adds stable project/task state. Use Hub 0.36.0 and Assets 0.17.0 for hardware sale cards, updating those before Desk through the [release executor](../kitchen/INSTALL.md). Existing Desk roles and company Finance assignments remain authoritative. [Workboard guide](../docs/WORKBOARD.md).

## Assignment and subtasks upgrade (0.26.0)

Only Desk changes. Hub 0.36.0 / Assets 0.17.0 remain sufficient for Workboard's
existing source cards. Assignment initializes disabled (no default or exceptions),
and existing tasks have empty subtask lists. Existing tickets are never reassigned
by the upgrade. No new Hub role or directory grant is required; Lunch is unaffected.

Check compatibility with the **committed 0.25 stable signature** before promoting
the new baseline. Build and test a populated 0.25 upgrade and a second 0.26 upgrade.
`KEBAB_WORKBOARD_BASELINE=/path/to/baseline` (hub/desk/assets subdirectories) enables
the populated fixture in `tests/desk-assignment-subtasks.test.mjs`. Include the
matching `assignment.js`, Workboard module, CSS and generated bindings in the
normal tested format-2 release. Kitchen derives the recipe version from mops.toml.
Configure the owner only after the separately authorized production rollout.

For the Workboard Operations card deploy Desk 0.26 then Hub 0.37 through the release executor. Existing screen approvals do not gain Workboard access; pair them again with the explicit Workboard choice if desired.

## Internal support bulk actions (0.27)

Deploy matching generated bindings, `queue-bulk.js` and `queue-bulk.css` with the
backend through the tested format-2 release workflow after production approval.
No persistent data type or Hub/Finance/Lunch policy changes are required. Check
the committed stable baseline and run `tests/desk-bulk.test.mjs` with
`KEBAB_WORKBOARD_BASELINE` pointing at the previous hub/desk/assets artifacts.
The new queue is paged; legacy `listTickets` retains its existing 500-row contract.
Bulk writes accept at most 50 explicit `(id, updatedAt)` targets per call, recheck
current staff access and source boundaries, and report per-ticket outcomes.

## Forms public intake

See [public forms, embedding and the Desk handoff](../forms/INTAKE.md) for setup, privacy boundaries and alpha limitations. External mail is not connected.

## Slack image and AI assistance upgrade (0.33.0)

Add bot scopes `files:read` and `files:write` to the existing Slack app, reinstall it in the workspace, and update its Hub token if Slack issues a replacement. Keep the existing Events subscriptions and support-channel membership. Desk Settings → Slack → Refresh pulls the Hub credentials. No public file-sharing scope is required. Downloads remain private; Desk stores its own copy under the ticket's access controls.

Settings → AI → AI assistance controls triage, title summaries, completion detection and follow-up reopening. It defaults to enabled, as triage did previously. The configured provider receives the original request and public conversation, excluding private notes. A staff completion statement or a requester confirming a staff solution may resolve the request; checklist, approval and hardware gates still apply. Disable assistance to retain manual status/reaction handling only. AI can misclassify natural language; the status message and audit note make decisions reviewable and the existing reopen action remains available.

Image jobs survive upgrades. Up to five attempts use increasing delays (1–4 minutes); inspect ticket activity and Settings → Slack for errors. After fixing scopes or availability, use Attachments → Retry image sync. PNG, JPEG, GIF and WebP are supported; each stored image is at most 1.5 MB, with 20 attachments per ticket and the existing global storage cap. Large Slack images use available previews; old placeholders and non-image files require manual handling. Deleting a Slack file does not erase Desk's stored copy, or vice versa. Include both systems in retention procedures.

Release validation must include real local Hub/Desk Wasm with mocked Slack/AI boundaries, a populated upgrade, the Desk frontend smokes, and the stable compatibility check against the committed baseline. A live Slack round-trip still requires a configured workspace and authorized test messages; local protocol tests do not certify workspace permissions.

## Shared workspace controls

Operational tables marked for shared controls offer **Table options** for finding
loaded rows and choosing columns. Header buttons sort only the currently loaded
rows; app filters, totals and exports retain their existing scope. Reset restores
the original order. Editable grids and existing app-owned queue sorting stay with
their workflows. Long marked selectors keep native selection and add an option
search. See [shared controls and evidence review](../sdk/WORKSPACE-UI.md).

## Periodic completion review (0.36.0)

With **Settings → AI → AI assistance** enabled and a working AI connection, Desk
checks open internal tickets in the background, including existing tickets and
public replies written in Desk. Every 15 minutes it visits at most 200 ticket IDs
and requests at most four AI reviews; larger queues take several runs. This is
independent of the browser and does not fetch older Slack history that was never
synchronized into Desk.

Desk 0.40 sends the original request, public replies in order and public workflow status/approval events to the configured AI. It quotes the latest public reply as evidence. An authorized agent can confirm completion, or the identified requester can confirm the solution worked after an agent helped. An unresolved part, a proposal or simple thanks keeps the request open. Private notes and manual status changes invalidate earlier completion evidence. Automatic SLA notices do not. Existing checklist, approval and offboarding rules apply. Falcon tickets use their own confirmed status workflow.

An eligible request still open after review becomes due again after six hours, subject to queue rotation. Failed AI calls retry after 15–60 minutes plus queue rotation. Customer projects, private notes and attachments are excluded. Conversations above 12,000 characters or 500 recorded events stay manual. With AI assistance enabled, a connected active Slack intake can also follow up after 24 hours without ticket changes. Each unchanged thread gets one successful reminder; failed delivery retries after six hours. The requester or an agent can reply `Desk: resolved` or `Desk: erledigt` to a reminder, or react with ✅ to the original message. Silence leaves the request open. No additional Slack scope is required.

Operator check: use a disposable internal request, add an explicit public staff
completion comment, and inspect its activity after a background cycle. An ordinary
unresolved request or incomplete checklist must remain open. Existing resolved
requests still follow the separately configured automatic *close* policy; this
feature sets **resolved**, not closed. No new Hub lane or Slack scope is needed.

### Operations summaries (2026-10-19)

Deploy this release before Hub 0.42 using the shared Kitchen update workflow. Existing central app Admin permissions remain required; no additional service or configuration is needed. Older Hub/TV clients keep their previous aggregate scope. See [Operations definitions](../docs/HUB-OPERATIONS.md).

## Optional Doku integration

Install Hub 0.44 and Doku 0.1 through Kitchen, save Doku permissions and check enforcement. Agents with Doku Author/Reviewer/Admin access receive a handoff link after confirming a resolved internal ticket solution. Existing Desk roles and Slack behavior are unchanged. No AI or Slack notification is added by this first milestone.

For CrowdStrike alert intake, use Desk 0.39.2 with Hub 0.47.0 and Assets 0.31.1 and follow [CrowdStrike setup](../docs/INSTALL.md#crowdstrike-falcon-endpoint-alerts-alpha).

## Open Messaging support channel

This optional connection serves one standard channel on the same Cloud Engine. The Desk backend acts as a sponsored OpenTeam agent. Hub continues to authenticate employees and supply their Desk permissions. A company can adopt this intake while its Hub directory and sign-in provider are managed separately.

1. In OpenTeam, create a dedicated agent and select an active employee or eligible group as sponsor. Approve the **Desk backend canister principal** as the agent key. In OpenTeam governance propose and approve the Open Messaging **member** role. Check the grant expiry and renew it before expiry. An inactive sponsor or revoked grant can stop intake. The agent needs no administrative role.
2. Create the support channel in Open Messaging. Match its visibility and guest access to the approved support audience. Use a human IT owner. Give the agent channel membership and permission to post. For an open channel, Desk can join during administrator setup. Use the immutable channel ID from its URL.
3. Open **Desk → Settings → Open Messaging** with a Desk administrator session. Enter the Open Messaging backend principal and channel ID. Choose an enabled company-wide internal request type. For a Slack move, match the type shown for the correct workspace **and channel ID** under **Settings → Slack**.
4. Enable intake. To serve contractors who have guest access, save the OpenTeam backend principal under **OpenTeam backend for contractors**. Desk verifies that the directory recognizes its agent, then checks the channel member’s stable ID, current activity and contractor kind before accepting a guest-authored request. These participants can work in their own threads. The guest path never provides staff access by email. The first successful connection starts after the newest existing root. Use **Sync now** and inspect the last sync time, linked ticket count and pending deliveries. A new human root should produce one ticket and a confirmation in that thread. Check a public reply from each side, an internal note, a supported image and a requester status reaction on the original post. Leave the old Slack intake running until these checks pass.
5. Under **Settings → Slack**, select **Existing threads only** on the original intake. Earlier ticket threads remain usable. For rollback, select **Accept new requests** on that same row before pausing the Open Messaging connection. Resuming the same channel catches up from its saved cursor, including new requests posted during the pause. The first binding fixes the backend and channel so existing tickets can keep their original destinations.

### Use this bot for personal app notifications

Configure the OpenTeam directory in step 4, then have a Hub owner select this Desk under **Hub → Settings → Notifications → Open Messaging notifications**. The agent can now deliver new Hub notifications privately to verified employees and contractors, including an internal buyer's Assets offer. Membership in the support channel is independent of private delivery. See [Hub delivery settings and receipts](../docs/INSTALL.md#open-messaging-direct-notifications).

### Membership for an organization-wide support channel

For an open standard channel, an Open Messaging administrator can mark it as a default channel. New directory members join when Open Messaging first sees them with active app access. This setting skips agents and guests. Enabling it leaves existing channel memberships in place. An existing person who gains app access later or becomes active again needs a separate membership check.

For a cutover, compare active employee and contractor IDs from OpenTeam with effective app access and the channel roster. Add missing people with their stable member IDs. A channel owner or administrator must explicitly invite eligible guest contractors. Check the result for each person, retain the owner and the sponsored Desk agent, and repeat the check after reactivation, a later app grant or a guest conversion. Access to the rest of Open Messaging follows the tenant’s app-role policy.

### What reaches the ticket

- A regular channel member's top-level message creates one internal request. Desk links a person only after the Open Messaging directory returns a unique matching email and the current Hub directory admits that person. An unlinked participant can continue in their original thread. The verified contractor path admits explicitly joined guest contractors when configured. Agents, integrations, partners and other guests are excluded.
- Public ticket comments go to the original thread. Internal notes remain visible to staff in Desk. Existing Desk routing, approvals, required checklist items, AI settings and notification preferences apply. Images use PNG, JPEG, GIF or WebP within 1,500,000 bytes per file. Private collateral belongs in the appropriate restricted workflow.
- A requester or admitted Desk agent can resolve with ✅ on the root. Removing that reaction or adding ↩️ can reopen. Open Messaging supplies reaction snapshots. A reaction added and removed between observations may be missed. For a time-sensitive decision, set the status in Desk.
- Polls run approximately every 15 seconds while the Hub directory is fresh and the agent has access. Delivery time depends on backlog and provider availability. A paused connection, stale directory or expired grant requires attention. Restore the same agent and channel, then sync again. Each outbound post has a Desk receipt. When delivery is uncertain, Desk looks for the receipt. An administrator can review the indicated thread and retry after confirming the receipt is absent.
- This connection starts new work from the activation point. A separate archive import requires its own source data, visibility review and decision about historical attachment bytes. Existing Slack ticket anchors continue to point to Slack.
