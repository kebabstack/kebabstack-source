# Project-only support membership

- Standard: integrated relaunch standard; Desk 0.41.0, based on 06c4087.
- Surface: Customer projects → Project & integrations → Project members.
- Primary task: administrators select colleagues to handle one support project without granting the internal helpdesk Agent role.
- Roles: administrator, existing group Agent, project-only member, requester, centrally denied person.
- Reviewed: 2026-11-18. Status: partial workflow verification; not full accessibility certification.
- Relevant rules: NAVIGATION-06 and the existing shared forms, permission and feedback patterns.
- Outcome: membership stored by stable Hub person ID, guarded by revision; each ticket read/write checks current project access. Hub denial remains authoritative. Removal clears assignments that no longer have access.
- Time savings: not measured; no quantified claim.

## Acceptance evidence

| Gate | Result | Evidence / limitation |
|---|---|---|
| Primary task and completion | Pass locally | Member picker, add, save, feedback and backend grant/revoke exercised. |
| Role and project boundaries | Pass locally | PocketIC regression allows project notes, replies, assignment and resolution; denies internal/foreign tickets, global queue/statistics and membership administration. Hub denial and stale revision covered. |
| Deep links | Pass locally | Project-only frontend smoke redirects global queue/settings routes; backend independently denies access. Production Hub launch pending. |
| Loading, empty, stale and forbidden | Partial | Explicit member loading/empty/unavailable/save failure feedback; stale search and revision tests. All network interruption timings not certified. |
| Concurrent editing | Pass locally | Revision conflict rejects overwrite; pending save disables controls and invalidates pending search results. |
| Lists and scope | Pass locally | Allowed-project list and assignment roster tested. No new export or global report grant. Max 100 explicit members; large fleet capacity not certified. |
| Canonical runtime and branding | Preserved | No token, logo, shell or palette fork. Suite guards apply. |
| Reflow and assembled UI | Partial | Actual IAB synthetic fixture at 1280×800, 320×568 and 640×320; no document horizontal overflow. 800px, dark theme and 200% text enlargement not separately reviewed. |
| Sticky global navigation | Pass locally | Real scroll to member form; top bar remained at top=0 at all three sizes. |
| Keyboard and accessibility | Partial | Keyboard search/save and focus tested; save restores focus. Full screen reader, contrast and reduced-motion audit not performed. |
| Privacy and audience | Pass locally | Existing retention and link behavior retained; administrator controls grants; membership does not override Hub access denial. |
| Notifications | Inspected | Project notification recipients and assignee choices use current project grants. Forms selected-recipient integration unchanged; no live test messages sent. |
| Guides and changelog | Updated | README, INSTALL, customer guide source/generated HTML, permission guide, source/served changelog. |
| Upgrades | Pass locally | Populated relaunch upgrade and second upgrade preserve history/members/assignment; exact packaged artifact validation recorded privately with release. |
| Suite and deployment | Pending at source review | Full suite and package receipts retained outside repository. No live-completion claim in this review. |

## Integrity map

Hub supplies active people, stable person IDs and app role. Desk derives `project_agent` only for centrally admitted members with explicit project grants; Hub's policy remains unchanged. New APIs are intentionally authenticated Candid-only administrative UI operations, generated into backend DID and browser IDL. No new REST, SDK or MCP endpoint is advertised. Forms already delivers to a named Desk project/type/source; no Forms binary change is needed. Existing AI, internal helpdesk, Workboard, Assets/employee detail and global reporting retain their prior gates.

Desk is the only new version line (0.41.0). Hub, Forms, Knowledge, Assets, Contracts, Watch, Trust, Crumbs, Bug, Vault, Kitchen, SDK, MCP, website and optional Lunch retain independent versions. The complete suite gate covers their shared integrity; this is not a new general capacity or all-workflow certification. Release packaging must preserve their published catalogue entries and deployed relaunch provenance.
