# OpenTeam → Kebabstack Hub

Hub 0.35.0 adds an optional **read-only directory source** for companies using
OpenSaaS OpenTeam and Kebabstack on Cloud Engines, including OpenCloud.
It is disabled until an owner reviews an import. Installing or upgrading Hub
never connects a company's OpenTeam automatically.

## OpenTeam sign-in

Hub 0.49.0 adds an optional sign-in method for employees and contractors. OpenTeam supplies the membership proof. Hub owns the person, app assignments and ticket permissions. The two installations can use different Internet Identity derivation origins. The one-time procedure links accounts under the user's control without requiring a shared principal or access to either browser session.

1. As a Hub owner, open **Settings → Company sign-in**, enter the backend canister ID of your own OpenTeam deployment and enable OpenTeam. Verify the backend against the deployment operator's records. Leave the existing Okta sign-in provider and directory sources enabled.
2. For normal self-service, the person confirms their existing Hub account with Okta. For an owner-assisted pilot, first verify the person's identity and enter their stable OpenTeam member ID and existing Hub person ID in the pairing controls. An email address alone is insufficient to grant a pairing.
3. Open a ticket link from the support channel in its own browser tab. Choose OpenTeam on the Hub sign-in screen and sign in using Internet Identity. Open OpenTeam **My account** in a second tab to generate an app **onboarding code**. It is single use and valid for 15 minutes. Enter it in Hub to finish linking. Keep the original ticket tab open through the whole exchange.
4. On a later visit, select OpenTeam and use Internet Identity to reach the original tool. Access still depends on the existing Hub person and that app's access policy. The console retains its separate owner/admin entry.
5. Revoke the individual link in Hub when a pairing changes hands, a browser identity is replaced or a person needs immediate removal from this sign-in method. For a company-wide departure, also apply the appropriate Hub or authoritative directory block. Apps can retain previously issued sessions until their own access check or expiry.

The Hub backend redeems the code at the configured provider using `team_redeem_code`. The provider confirms the member ID. Hub checks the active human member and their OpenTeam sign-in binding. Keep codes in the sign-in form. A chat message, ticket comment or support transcript would expose a live credential. Linking confirms control of both accounts; the two origin-specific principals do not reveal an Internet Identity anchor number.

Sign-in requires the native `team-directory` 2.31 or later in major version 2, including the onboarding and human sign-in binding methods. A verification accepts at most 10,000 directory records and 20,000 binding rows. The Hub's OpenTeam session lasts up to five minutes. Renewal checks the provider again. If membership or the primary OpenTeam sign-in changes, renewal stops. Accounts can use Okta independently during a provider outage. An OpenTeam browser logout does not signal Hub.

Each code is redeemed only once. Hub refuses to link if the returned member ID differs from the expected person, including when someone pasted a code for another person. The provider can consume that code and can activate an invited member under its own onboarding rules. Ask the intended user to generate a fresh personal code for a retry.

## Directory setup

1. Open **Hub → Directory sync → OpenTeam** as a Hub owner.
2. Give the source a name and paste the **OpenTeam backend canister ID** from
   that deployment. A website URL is not a backend ID. No API key is required by
   the reviewed roster API; if the provider restricts roster readers, its
   operator must permit the Hub backend canister. Network reachability between
   the two deployments is required.
3. Keep the default employee scope, or deliberately include contractors and
   partners. AI agent identities are always excluded. Exclude stable member IDs
   already managed by another source, including the initial Hub owner's account
   if that address exists in OpenTeam.
4. Choose **Save & preview**. Review additions, updates, source deactivations and
   conflicts. No people change during preview. Up to 50 changed rows/conflicts
   are shown; the counts cover the full snapshot. Resolve and repeat as needed.
5. Choose **Apply & enable sync**. The same snapshot must still be current.
   Hub reads the full roster every five minutes, independently of the Okta pull
   interval. App permissions, Finance, authentication and groups stay in Hub.
6. Check the source's last successful sync and current error state. **Pause**
   stops imports but retains existing accounts/access. Editing the import scope
   pauses the source until a new preview is applied. Imported people appear in
   People with the source name and can use the Hub's existing sign-in methods.

A new source is authoritative directory input: an owner must trust its operator
and verify that it is their company's deployment. Treat it like granting an IdP
permission to provision employees. This connector does not prove the authenticity
of the source's employment decisions.

## Identity and departure behavior

- The pair `(source ID, OpenTeam memberId)` is permanent. Changing an email
  retains the Hub person ID and its central assignments.
- An email belonging to another current or historical Hub identity blocks the
  import. We never infer that these are the same person and transfer roles.
  Existing-source migration is deliberately not an automatic merge: exclude
  those IDs and reconcile ownership before moving a populated directory.
- Explicit `active=false`, an out-of-scope member or a missing member in a
  verified complete roster makes that source account inactive. Other active
  sources or audited force-active overrides can retain access; Hub's manual
  block continues to take precedence. Initial inactive imports do not mean a
  new employee departure. Changes enter the existing Hub lifecycle path, which
  connected Desk/Assets workflows consume according to their configuration.
- Five or more deactivations affecting at least 20% of an active source, or an
  empty roster replacing any active source, require owner preview and approval.
  This holds the last good roster instead of applying a surprising bulk change.
- OpenTeam erasure tombstones scrub the mirrored source name, email and profile
  attributes and remove that account's force-active override. The member ID
  cannot be revived. Hub's person registry/history, records in other tools and
  statutory retention are separate: this is **not** a suite-wide data-erasure
  receipt or a claim of complete GDPR fulfillment.
- A failed, unsupported, incomplete or changing response applies nothing.
  Last-success time remains visible; after 15 minutes the view marks sync
  overdue. There is no outage-based mass deactivation. Operators must handle
  urgent access removal in Hub during an outage. Delivery latency includes the
  polling interval, availability and downstream refresh/lease enforcement;
  it is not instantaneous revocation.

## Compatibility boundary

| Capability | Hub support |
|---|---|
| `team_info` handshake + `team_members_page` | Implemented; native Candid calls from the Hub backend |
| Stable member ID, names, email, title, department/manager IDs | Mirrored; department names and org-chart UI are not imported |
| Explicit active/erased/kind fields | Checked; missing activity or unknown kind fails the snapshot |
| Polling, complete snapshot validation, change sequence consistency | Implemented; 30-second bounded calls, 2-minute overall read budget, ≤100 pages / 10,000 records |
| Push subscription / change feed | Not used; five-minute polling |
| OpenTeam roles / groups / protected flags | Not imported as Kebabstack rights |
| Hub roles, per-app policies and Finance | Remain configured centrally in Hub |
| OpenTeam sign-in alongside Okta | Optional from 0.49.0; owner enablement, onboarding code and an existing Hub identity |
| OpenSaaS shared sign-in / Launchpad leases | Not implemented by this connector; existing Hub SSO remains separate |
| OpenSaaS AI gateway / service trust / write-back / erasure receipts | Not implemented by this connector |
| Existing Lunch `team_info` / `team_members` provider | Preserved; separate minimal Hub provider contract |

The accepted profile is `team-directory` major 2, minor ≥29, with `changeSeq`
and explicit active/kind fields. Version 3 is rejected until reviewed. The
reference inspected was OpenSaaS **team-directory 2.35.0**, commit
`b8ca1a1d2811e2ca68cc5b1eda002aaebd2a7d6d` in the
[OpenSaaS organization](https://github.com/open-saas-and-aiware). Its source was
reviewed with authorized access. No private upstream implementation is vendored
or relicensed here. The consumer and synthetic fixture are independently written.
Accepting a compatible major/minor is a handshake policy, not a claim that every
provider version has been run against a real customer deployment.

## Verification and release status

`tests/openteam.test.mjs` exercises the native wire interface against a local
synthetic provider, real Hub state, negative permissions, complete-page checks,
identity conflicts, stale previews, departure guards, polling and upgrades.
The synthetic provider can also mutate between calls to reproduce roster skew.
It is not a deployed OpenTeam instance. `hub/test/openteam-ui.mjs` covers owner
review, staff read-only access, escaping and draft preservation.

For a populated prior-version upgrade, set `KEBAB_OPENTEAM_BASELINE` to the
verified Hub 0.34.0 Wasm and run the backend test. New sources persist across a
candidate upgrade; preexisting Lunch, Finance and owner settings must survive.
Committed stable signatures are checked separately without replacing them.

Hub 0.35.0 ships this connector as an **optional alpha feature**. Publishing or
deploying it does not connect any OpenTeam instance. A joint pilot against the
customer's actual OpenTeam build remains the final deployment acceptance step.

For a sign-in pilot, owners can keep Okta as their authoritative directory. The optional account link works with the existing Hub person and makes no directory import. Run `node --test tests/openteam-signin.test.mjs` for the Hub and Desk canister contract and `npm run test:openteam-browser` for the ticket-link journey with Chrome and Playwright. The browser fixture supplies test II and Okta identities and the OpenTeam provider contract; an integrated pilot exercises the company's real providers.

## Planning an exit from Okta

Treat sign-in, directory ownership and group membership as three separate decisions. A successful ticket sign-in proves one person's access. Moving an existing SCIM-managed population requires additional evidence.

| Decision | Evidence to collect before changing production |
| --- | --- |
| Is OpenTeam maintained well enough? | Compare dated snapshots against the workforce system. Include new hires, leavers, returning employees, contractors with end dates, renamed users, duplicate and recycled emails, and people without a usable sign-in. Assign a named owner and an update deadline. Agree how to block a user while OpenTeam is unavailable. |
| Can every existing person retain their records? | Reconcile stable Hub person IDs to verified OpenTeam member IDs. Review the unmatched and ambiguous records individually. The directory preview rejects duplicate upstream emails and current or historical identities owned by other sources. A sign-in pairing does not transfer source ownership. |
| Who maintains all group-based access? | Inventory SCIM-owned groups, memberships and their consumers, including Desk support routing, app policies, Finance/management seats, reporting and Lunch connector scopes. The OpenTeam directory connector imports people, while group ownership and Kebabstack roles require a separate plan. Verify effective grants and denials for representative people before and after the proposed transfer. |
| Can the switch be reversed? | Rehearse on a populated test installation. Record person IDs, ticket ownership, group IDs, individual overrides and access before the change. Test onboarding, a rename, offboarding, owner recovery and a return to Okta. Keep a tested owner passkey and controller recovery path throughout. |

An owner-reviewed transfer for an already SCIM-owned person that preserves their stable ID through this OpenTeam importer is a prerequisite for a populated cutover. The current importer refuses conflicting ownership. Removing a SCIM source can drop its people and send deactivations to connected apps. Resolve the transfer and group plan before using source removal. Pausing SCIM in Hub is reversible, but further pushes are refused while it is paused; rehearse resynchronization.

Once these checks pass, pilot provisioning with a clearly bounded cohort and compare effective access through both sign-in methods. Retire Okta SSO only after the intended users can sign in, receive support and recover access through the replacement. Retire SCIM separately once the replacement owns the reconciled records and lifecycle events. Decisions about other services federated through Okta belong in their own migration inventory.
