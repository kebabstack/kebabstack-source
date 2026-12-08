# 🍢 desk

The interface follows the [shared Kebabstack standard](../design/README.md): canonical identity, semantic light/dark colours and common navigation/control sizes. Product access and workflow boundaries remain explicit.

Desk 0.23.0 brings coverage planning, incident response, service status and **Time & compensation** into one consistent workflow. Configuration stays under each on-call project's Settings; reporting access comes from Hub 0.31.0. See [ONCALL.md](ONCALL.md), [STATUS.md](STATUS.md) and [REPORTING.md](REPORTING.md) for setup and alpha boundaries.

App roles are managed exclusively in [Hub → Permissions](../docs/APP-PERMISSIONS.md). Active Hub owners/admins and per-app Admins can see and manage all app content. Employees retain their own and explicitly shared content; Watch requires an explicit Viewer/Admin grant by default.


Desk 0.42.0 can receive employee and contractor support requests from one Open Messaging channel. Public replies, supported images and status changes follow the ticket's original conversation. IT can move new intake while keeping existing Slack tickets reachable. The connector runs in the Desk canister and uses an OpenTeam agent grant. See [Open Messaging setup and cutover](INSTALL.md#open-messaging-support-channel).

From Desk 0.42.1 and Hub 0.50.0, the same agent can send new personal Hub and app notifications by direct message. A Hub owner enables delivery once for the registered Desk. See [private notification setup](../docs/INSTALL.md#open-messaging-direct-notifications).

Service management on the skewer: a request catalog with typed forms,
checklists, approvals and SLAs; an append-only timeline per ticket; roles
and queues from hub groups; notifications through the hub; assistive AI.

- **Requesters** file from the catalog, follow their requests, approve what
  is routed to them.
- **Agents** work the queue: assign, wait, resolve, checklist, internal notes visible only to the support team.
- **Admins** shape the catalog and settings.

Built on `mo:kebab-hub` — desk has no user list, no login lane and no chat
tokens of its own. See [CONCEPT.md](CONCEPT.md) for the design and what it
keeps from its predecessor, [INSTALL.md](INSTALL.md) to run it, and
`docs/agent/desk-actions.md` for driving it from an AI assistant.

```
desk/
  backend/main.mo      persistent actor (catalog, tickets, events, approvals, SLA, AI)
  dist/                index.html + app.js SPA, idl.js generated from backend.did
  test/run-smoke.sh    jsdom walk-through in all three roles
  CONCEPT.md · INSTALL.md
```

Status: alpha. **Slack intake** since 0.5.0: a support channel becomes a queue
(message → request, bot answers in the thread, replies both ways, ✅ by the requester or
Desk staff resolves, removing it reopens; a bystander's ✅ is ignored since 0.28.0);
agent replies appear under the agent's name when the Slack app has `chat:write.customize` (0.29.1);
replies on finished requests are kept, owners are asked whether to reopen, ↩️ on the first message
reopens, and the AI assistant reopens genuine follow-ups when a key is configured; 🔒 marks closed (0.30.0);
Since 0.33.0, AI assistance also summarizes new Slack titles and resolves clear completed-work comments by Desk staff, with a visible audit note and the same approval/checklist/offboarding gates as manual resolution. Newer ticket changes invalidate an in-flight completion decision. This reduces repeated status entry; human review is still needed for ambiguous comments and blocked workflows. Without AI credentials or with assistance disabled, explicit buttons/reactions remain available.
PNG/JPEG/GIF/WebP images synchronize both ways as public attachments with bounded retries. Images over 1.5 MB use Slack's available smaller preview; unsupported/oversize files and exhausted storage produce visible notices. Staff can retry failed image transfers from Attachments. Historical placeholders are not automatically imported. The bot requires `files:read` and `files:write`; copying an image creates another retained copy in the destination, not a linked deletion policy.
The Slack app is configured once in the hub and assigned to desk there. Teams
intake is not shipped.

Custom domains are supported; see [INSTALL.md](INSTALL.md#custom-domain-for-an-existing-desk).

## Working in Desk

Employees start in **My requests**, choose a service with **New request**, and see
who is helping, what happens next and the conversation on one ticket page. They
can reply, attach a file, mark their request as solved or reopen it.

Agents start in **Internal support**. Filters show assigned, unassigned, waiting,
overdue and completed requests. On the ticket, assignment and status sit beside
the chronological conversation. Routing, target dates, related links and activity
are expandable. **Internal note** is visually distinct from a public reply; AI
suggestions are drafts for an agent to review. Attachments remain public, so they
cannot be added while composing an internal note.

The ticket checks for changes every seven seconds while visible (polling, not a
streaming connection). Refreshes preserve the reply, internal-note draft and
open editors. Reply drafts stay in memory while navigating between requests;
they are cleared at sign-out and do not survive a page reload or closed tab.
A browser unload warning helps prevent accidentally discarding them.

Links and basic Slack/Markdown formatting are displayed without trusting HTML.
Names already present in a Slack mention are shown; otherwise its Slack ID is
retained. Resolving every Slack ID to a name and improving Slack delivery retries
are separate transport work, not part of this frontend release.

Local verification: `bash desk/test/run-smoke.sh` and
`node --test desk/test/experience.test.mjs` from the repository root after `npm ci`.

Hub profile pictures appear in the header and ticket conversation when the Desk
connector has the `avatars` lane. Desk fetches only the signed-in person and
visible ticket participants, in batches of four. Pictures stay in browser memory;
there is no public photo URL or persistent image copy in Desk. Missing pictures
fall back to initials.

## Person context in Desk

Agents can open permission-checked summaries of related employee records in Desk.
See [employee context and directory follow-up](../docs/LIFECYCLE.md) for the workflow,
data boundaries and rollout. App roles remain managed in Hub.

## Project-only support access

Desk 0.41.0 lets administrators select up to 100 colleagues under each customer project's **Project & integrations → Project members**. Colleagues with Hub Desk Requester access can handle that project's tickets, including private notes, assignment and resolution. They retain their own employee requests. Global IT queues require Agent or Admin. Hub No access and deactivation override these grants, and removing a project member is checked on the next operation. Existing support-group access remains available to Desk Agents.

For an appeals team, create a customer project and connect its Forms source. This provides a focused queue and explicit membership while the existing Desk backend, administrator access and backup responsibilities continue to apply.

## External customer support

Desk 0.12 includes **Customer projects**: separate product workspaces with Hub-group support teams, configurable intake forms, an embedded widget and scoped server API keys. External customers use a private ticket link without a Hub account. Customer contacts are separate from employee identities and lifecycle context.

This is logical access separation inside one company’s Desk. Company admins and infrastructure controllers remain trusted across projects; it is not a separate encrypted tenant for each customer. See [Customer support](CUSTOMER-SUPPORT.md) for operator steps, exact API contracts and first-version limits.

Customer projects automatically delete completed requests after 90 days and inactive open requests after 365 days by default. Admins configure project retention and notices in **Project & integrations → Privacy & retention**; the adjacent **Embedding guide** explains widget/API setup. Ticket privacy controls support reviewed exports, immediate erasure and expiring holds. Historical backups need the documented rotation and deletion-journal restore procedure; this is GDPR support, not a compliance certification.

## Customer request types and workflows

Since 0.13.0, each external customer project has its own request types, form fields,
service targets and optional ordered workflows. Configure them under **Project &
integrations → Request types & workflows**; a refund template is available to adapt.
Agents see the current step, required checks, responsible team and approval action.
Hub remains authoritative for permissions. Current tickets keep their definition when
configuration changes, and workflow records follow the project's automatic deletion.
See [Customer support guide](CUSTOMER-SUPPORT.md#request-types-and-workflows) for
operator behavior, API selection, upgrade behavior and the current limits.

## Hardware follow-up (0.14)

Confirmed offboardings show verified Assets progress inside the person panel. Handle each device in Assets and let Desk check the result before closure; unavailable sources remain unverified. Reactivation pauses outstanding work. See [Hardware offboarding](../docs/HARDWARE-OFFBOARDING.md).

## Hub Operations

This app contributes aggregate-only, Admin-authorized summaries to Hub → Operations. See [definitions, access and freshness](../docs/HUB-OPERATIONS.md). Individual records remain in the app.

## On-call planning preview (0.16)

Internal operations teams and existing customer projects can prepare bounded
on-call schedules with daily/weekly rotations, backup coverage and accepted
future-shift replacements. Drafts are private to admins; published plans follow
Hub team access. Planning alone sends no incident notifications. The response extension below
adds an explicitly configured Hub channel; scoped hourly payroll reporting is added by the 0.19 alpha in [REPORTING.md](REPORTING.md).
See [On-call planning](ONCALL.md) for the workflow, limits and disposable preview.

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

## IT Workboard (0.25.0, alpha)

Desk → Workboard combines own project tasks, internal requests and optional Assets sales. Projects use personal or existing Hub-group audiences; source access remains separately enforced. See [the operator and decision guide](../docs/WORKBOARD.md).

## Automatic assignment and subtasks (0.26.0)

In **Settings → Assignment**, an administrator chooses the default owner for new
internal tickets. Optional exceptions choose a different person per request type
or explicitly keep that type unassigned. Only active Desk agents/admins from Hub
are eligible. Portal, agent, Slack and newly created directory reviews use this
same rule; existing tickets and customer-project workflows are unchanged. An
unavailable override uses the valid default, otherwise the ticket stays unassigned.
The queue warns staff about unavailable configured owners; the ticket activity
explains the decision. Review the rules after a team change. No round-robin,
workload balancing or automatic reassignment of existing tickets is implied.

Workboard tasks support up to 50 simple title/checkbox subtasks. Progress appears
on the card. Save records the task and checklist together; unfinished subtasks
block Done. Reopen the parent before adding unfinished work to a completed task.
Subtasks share the parent's audience, owner and archive lifecycle. They do not
create separate tickets, notification streams or nested task trees.

Hub 0.37 Operations shows shared Workboard project totals and subtask progress; paired TV screens require explicit Workboard inclusion. See [the Operations scope](../docs/HUB-OPERATIONS.md).

## Onboarding from the directory (0.30.0)

Switch on **Settings → General → Create an Onboarding request when a new person appears in
the directory** and every person the Hub reports as new becomes an internal Onboarding request
with name and date filled in; the Onboarding checklist, hardware and manager stay with IT. One
request per person; an import of more than ten people in one batch creates none. Needs Hub 0.38.

## Notification deliveries (0.28.0)

Every answer from the Hub's notify lane is kept (last 200) and listed under **Settings →
Log → Notification deliveries**. A refused lane, a missing recipient or an unreachable Hub
is visible there instead of silent. The Hub decides about bell, Slack and e-mail from that
point; acceptance by the Hub is not proof that a phone showed the message. Set **This desk's
URL** under General, otherwise Slack replies and notifications carry no link to the request.

## Bulk actions in Internal support

Agents and admins can tick individual requests or use the header checkbox for all
displayed rows. **Select all matching requests** includes further pages of the
current filter; changing filters clears the selection. Pick **Assign to me**,
another available agent, unassigned, a status or a target date, then apply to the
explicit count. Dates use 00:00 UTC, as in the individual editor.

The result shows updated, already matching and review-needed requests. Each
successful change has the usual ticket activity and notifications. A concurrent
edit, pending approval, unfinished checklist or offboarding requirement can keep
a request unchanged. Review the linked request before retrying an uncertain
result. Requests are processed in batches, so a lost connection or leaving the
page can stop remaining batches after earlier ones completed. Customer projects
keep their own workflows and are excluded. No new Hub permission is needed.

## Forms public intake

See [public forms, embedding and the Desk handoff](../forms/INTAKE.md) for setup, privacy boundaries and alpha limitations. External mail is not connected.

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

## Operations follow-up

Hub 0.42 with Desk 0.35 separates onboarding/offboarding requests and includes your personal Workboard tasks alongside shared-project tasks. Lifecycle links open matching internal queue filters; closed work and linked records are excluded from task totals. TV sharing stays unchanged. See [Operations definitions](../docs/HUB-OPERATIONS.md).

## Documentation handoff (0.37.0)

On a resolved internal ticket, confirm a reusable solution under Documentation, then create a Doku proposal. Requires Hub 0.44 and Doku 0.1 with Author/Reviewer access; publication is a separate human decision. Reopening invalidates the confirmation. Customer-project tickets and automatic AI proposals are excluded. See [Doku](../knowledge/README.md).

## CrowdStrike Falcon in internal support

Hub can send new or updated Falcon endpoint alerts to the ordinary agent queue. Each Falcon composite ID maps to one internal ticket. The Falcon queue shows detections whose last known provider status is New, In progress or Reopened. Closed alerts remain accessible in the helpdesk. Use Assign to me on its detail page to queue acknowledgement. An internal activity entry records the provider readback. Choose New, In progress, Reopened or Closed on the alert ticket. To close an active detection, select True Positive, False Positive or Ignored. Desk keeps the change pending until Hub reads the requested state back from Falcon. If another operator changes the detection first, review the refreshed state in Desk before submitting again. A direct Falcon link opens the investigation. See the [Hub setup guide](../docs/INSTALL.md#crowdstrike-falcon-endpoint-alerts-alpha).

In Active, the Status column shows the Desk workflow. Select the requests, then choose Change status and Resolved or Closed. Leave open skips detections that still need investigation and reconciles existing Falcon closures. To close the remaining selected detections together, choose their shared classification. Desk reports queued confirmations and lists skipped requests individually. Both closing choices resolve the Falcon ticket after provider confirmation.


Falcon tickets use the directory identity matching the alert’s UPN or email. When Falcon reports only a local account, a unique Assets assignment identifies the affected employee. A serial from Falcon takes precedence; otherwise Assets checks the hostname against MDM device names, inventory tags and serials, including a complete serial at the end of a managed hostname. When both the login and the inventory match are inconclusive, Desk shows “Affected employee not identified”. Opening a ticket shows the current device assignment with the viewer’s Assets permissions. The originating alert and the private support-team visibility are preserved.

For tickets created by a connected form, the conversation includes a private Kebabstack bot note for each recipient selected in Forms. The note changes from queued to sent when Slack accepts the message. Skipped, disabled, failed and unconfirmed delivery are recorded separately. Use the recipient name and email for follow-up. The public customer link excludes these notes.

To accept external appeals in the IT helpdesk, register the Forms backend and form number in Desk → Settings → Forms. In Forms → Publish & connect enter the Desk backend and source number. New submissions appear in Internal support. External contact details remain unverified and separate from directory identities.
