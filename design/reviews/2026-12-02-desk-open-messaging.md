# Desk Open Messaging support intake

Desk 0.42.0 extends the existing employee queue. A sponsored OpenTeam agent connects the Desk backend to one Open Messaging channel. A Desk administrator chooses the request type, observes delivery, pauses intake and can restrict an existing Slack intake to its earlier threads. Requesters and staff use their existing ticket and chat views.

| Area | Scope and evidence |
| --- | --- |
| Identity and visibility | Open Messaging admits its own agent principal. Desk resolves eligible authors using current directory data and Hub roles. The optional directory check admits invited, active contractors as channel-only participants. Partners, other guests and agents are excluded. Public comments and supported images reach the original thread. Internal notes stay in Desk. |
| Upgrade and cutover | First activation establishes a cursor. Existing tickets keep their original anchors. Per-ticket queues, cross-checks against receipt text and cursor state cover replay and ambiguous delivery. The Slack cutover selects one connection by ID. |
| Existing user interface | Settings uses native labels, fields and buttons. The ticket composer and origin name the selected transport. Existing design tokens, navigation, logos and sign-in remain shared. |
| Verification | The integration tests exercise the Desk Wasm with isolated Hub, Open Messaging member API and Slack boundaries. A synthetic provider can control failure, ordering and identity cases. Release receipts separately identify the actual packaged and live checks. |
| Independent components | The OpenTeam agent grant belongs to Open Messaging. Hub provisioning and company sign-in continue on their own release lines. SDK, MCP, website, other applications, optional Lunch, release executor and shared design assets have independent versions. |
| Limits | Reaction snapshots can coalesce temporary changes. Visibility, retention, account revocation and backlog affect delivery. Full assistive-technology certification and a sustained tenant-scale load test remain outstanding. |

The operator setup and recovery procedure is in [Desk INSTALL](../../desk/INSTALL.md#open-messaging-support-channel). The Candid configuration methods are administrator operations used by the Desk settings page.
