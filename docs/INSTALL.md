# Install Kebabstack on your Cloud Engine

**First look? [Start here, with or without a coding agent](../START_HERE.md).**
From the cloned repository, run `npm start` with Node.js 24 recommended
(minimum 22.22.2). The preview needs no `npm ci`, sign-in or Cloud Engine.
Run `npm run check:quick` for an optional local check.

## A · Install with Kitchen

Use this path for a **fresh pilot with synthetic data**. If you already have
a workspace, use the [update guide](../kitchen/INSTALL.md) instead. Section B
is an alternative for operators setting up Hub and Vault manually.

Kitchen is the installer. Its frontend, Pantry, hosts setup and the release
catalogue. The operator deploys these once. Hub owners then install apps
in the browser. Keep CLI access for recovery, controller management and
installer upgrades.

### A0 · Prepare a clean clone

Use a POSIX shell. You need Git, Node.js and npm, Python 3.11 or newer,
the ICP CLI and ic-wasm. [CI](../.github/workflows/check.yml) uses Node 24
and Python 3.12. If the two ICP tools are missing, the CI installation is
`npm install -g @icp-sdk/icp-cli@1.4.0 @icp-sdk/ic-wasm@0.11.1`.

Skip these two commands if you are already in a fresh Git clone.

```bash
git clone https://github.com/kebabstack/kebabstack-source.git
cd kebabstack-source
```

From the repository root, verify that `git status --short` prints nothing.
If there are changes, use another clone. The packer reads committed files
from Git and rejects dirty checkouts. Never commit deployment IDs to proceed.

```bash
npm ci
export PATH="$PWD/node_modules/.bin:$PATH"
sh kitchen/tools/preflight.sh --tools-only
```

This installs the pinned Mops toolchain and runs local checks without
reading your CLI identity. Fix any missing tools before continuing.

### A1 · Build locally

The build downloads dependencies and packages all recipes. It needs network
access but no live deployment. Run from the root in the same terminal.

```bash
python3 kitchen/tools/pack-recipes.py --build
```

**Checkpoint.** Look for a successful exit and the printed path ending in
`kitchen/dist/recipes/index.json`. If the build failed, stop here even if
an older index exists. The [contributor guide](../CONTRIBUTING.md) covers
full verification.

### A2 · Operator only — connect and deploy

**Stop here if you are a coding agent.** The operator handles console login,
identity selection, deployment and all private codes in their own terminal.
This creates live services on a Cloud Engine. Node rental, usage and external
services may cost money. Ordinary ICP subnets use a different funding model.

1. Open an isolated, provisioned Cloud Engine. In Open Cloud, follow
   [Connect your ICP CLI](https://opencloud.org/help/apps-deploy-with-icp-cli).
   Use the console's link command for the exact sign-in origin. Skip linking
   if you already have the correct identity. Save the subnet ID for later.
2. Run `icp identity default` to note the previous selection. Select the
   linked identity with `icp identity default NAME`, replacing `NAME` with
   its CLI name. This changes the default for other CLI commands too.
3. From the repo root, run `sh kitchen/tools/preflight.sh`. This checks for
   a selected identity. Verify that `icp identity principal` matches the
   console principal and that you have the correct engine and subnet.

In the same terminal, enter the actual subnet ID at the prompt.

```bash
cd kitchen
mops install --locked
printf 'Pilot subnet ID: '
read -r SUBNET_ID
```

Only after those steps succeed, deploy Kitchen and Pantry to the selected
engine. The implicit `ic` environment targets mainnet.

```bash
icp deploy -e ic --subnet "${SUBNET_ID:?Enter the pilot subnet ID first}"
```

Keep the backend ID and frontend URL from the output. After a successful
deployment, use the same controller identity from `kitchen/` to generate
the private, one-time setup code.

```bash
python3 ../tools/setup-code.py kitchen --environment ic
```

The code appears in the terminal. Never share it, a claim link or a claim
code in chat, screenshots or logs. Restore your previous CLI default when
finished with controller work.

### A3 · Create and verify the workspace

1. Open the **frontend** URL. Check the update service ID against your
   backend ID. Choose **Sign in** with Internet Identity.
2. Enter the Kitchen **Setup code**, choose **Create workspace** and confirm.
   Wait for **Your hub is ready**. This creates Vault and the Hub backend
   and frontend.
3. Save the separate Hub **claim code** privately. Choose **Open your hub**,
   sign in with the same identity, and enter the organisation name, your name
   and work email. Verify the prefilled code and select **Claim this hub**.
4. As owner, open **Apps → Add app**. Install Desk and Assets. In Hub
   **Permissions**, save each app's policy before its first protected sign-in.
   Test a ticket and a device assignment using synthetic records. Verify
   that an unauthorised test user cannot access them. AI keys and external
   integrations are optional.

If interrupted, sign back in to Pantry with the identity that started the
job. Check progress and any services already created before retrying.
If the setup code was lost before creation, the controller can run the
setup helper again to rotate it. One installer cannot create a second
workspace after it has a Hub.

Before real data, review [permissions](APP-PERMISSIONS.md), [known limits](GAPS.md)
and [recovery](OPERATIONS.md). Use the [release workflow](../kitchen/INSTALL.md)
for updates. Publishing a bundle alone does not update running apps.
Redeploying the whole release store can remove older immutable packages.

## B · Install by hand

Use the same clean clone, installed tools and root PATH from A0. Follow the
operator precautions in A2. Keep all deployment-specific edits private.

### B1 · Link the CLI to your engine identity (once per machine)

```bash
icp identity link web my-engine --auth https://opencloud.org
icp identity default my-engine
icp identity principal   # must print the principal you administer the engine with
```

Sign in with your passkey when the browser opens. If your console lives at a
different URL, use that as `--auth` — the origin determines the derived
principal.

### B2 · Find your subnet id

Copy the subnet ID from your engine console and set it once for both deploys.

```bash
printf 'Pilot subnet ID: '
read -r SUBNET_ID
```

### B3 · First deploy (two phases)

The frontend needs the backend's canister id, which only exists after the
first deploy — hence deploy, patch, deploy:

```bash
cd hub                   # from the repository root, after npm ci and PATH setup
mops install --locked
icp deploy -e ic --subnet "${SUBNET_ID:?Enter the pilot subnet ID first}"
```

Note the two canister ids in the output (`Created canister backend with ID …`
/ `… frontend with ID …`). Read them from the deploy output — do NOT rely on
`icp canister status --id-only` in scripts; on some CLI versions it returns
nothing, and an empty shell variable silently produces broken sed patches.
Verify every substitution with a grep before redeploying. Then:

1. In `dist/index.html`, replace `__BACKEND_CANISTER_ID__` with the
   **backend** canister id.
2. Recommended (before anyone signs in — this cannot be retrofitted without
   orphaning accounts): pin the Internet Identity derivation origin so a
   custom domain later signs the same people in. In `dist/index.html` set
   `CANONICAL_ORIGIN = "https://<frontend-canister-id>.icp.net"` and create
   `dist/.well-known/ii-alternative-origins` listing every origin:
   `{"alternativeOrigins":["https://<frontend-canister-id>.icp.net"]}`
3. Optional console polish: in `icp.yaml` set
   `__META_BASE_URL: "https://<frontend-canister-id>.icp.net"` under the
   frontend's environment variables (named app + icon + Open button).

Deploy again to apply:

```bash
icp deploy -e ic --subnet "${SUBNET_ID:?Enter the pilot subnet ID first}"
```

Configure a private one-time claim code using the deployer's controller identity:

```bash
python3 ../tools/setup-code.py hub --environment ic
```

### B4 · First run — claim the hub

Open `https://<frontend-canister-id>.icp.net`. The login screen says
**"First run"**. Sign in with your passkey — the wizard asks for three
things plus the code: organization name, your name, your work e-mail,
and the one-time claim code from the operator. That creates you as
the first person in the directory, links this passkey to you and makes you
**owner**. The operator already configured the code via CLI. From here on roles are set per person under
People → Directory (Role column) and every connected app mirrors them.

An unconfigured Hub without a code accepts setup only from its actual canister
controller. A browser login can have a different principal from the CLI because
identity derivation is origin-specific; use the setup code for the browser flow.

Break-glass (lost passkey, no owner left): the CLI identity that deployed is
a controller and may still run
`icp canister call backend addAdmin '("<principal>", "label")' -e ic`.

### B5 · Add people

**Manually:** *People* → Add person (or "Add + invite" in one go) → the
one-time invite link. They open it, sign in with their own passkey, and are
linked to their directory entry — from then on every connected tool can
resolve their sign-in.

**SCIM:** *Directory sync* → *Connected sources* → *Connect a source* (a name for the identity provider, optionally the
mail domains it may provision) → the bearer token is shown once; point that IdP's SCIM
provisioning at `https://<backend-canister-id>.icp.net/scim/v2` — people appear automatically,
deactivations trigger best-effort pushes after Hub receives the change. Several identity
providers = several sources with their own tokens (hub ≥ 0.20): each sees and changes only the
people and groups it pushed, an address is provisioned by one source at a time, a group name
is unique across the hub. Profile attributes the provider pushes (title, enterprise fields, the
work address as `city`/`state`/`countryCode`, custom schema attributes) are stored under those
names and can drive an app's exclude filters (hub ≥ 0.20.1). User and group endpoints exist;
consult the Hub help and test your IdP's SCIM operations against this implementation before
enabling provisioning.

**Okta pull (optional module):** the hub can also pull an Okta org directly
(API Services app, private_key_jwt, read-only) — *Directory sync* → *Okta pull* walks you through it.

### B6 · Connect tools

Every KebabStack tool (and anything you build) consumes users from the hub
over one contract: scoped access, best-effort `hub_deactivate` pushes and
one-time ticket sign-in. The bundled apps pull a complete directory every 30
seconds and deny access at 60 seconds without fresh Hub confirmation. See
*Connectors* in the portal for the candid and registration.

### B7 · Backups (recommended before the first real upgrade)

Deploy the vault once and let it snapshot the hub and every app on a schedule
— see the [Vault guide](../vault/INSTALL.md). From then on the hub's **Backups** page
(owners) is where you snapshot before an upgrade and restore if one goes
wrong.

## Troubleshooting

- **Setup asks for a code:** use the code configured for this backend. If the
  operator did not generate it, use `tools/setup-code.py` from the controller CLI.
  Signing into the same identity service at another origin can yield another
  principal; a passkey login is not automatically a canister controller.
- **App sign-in fails after a Hub outage:** restore Hub connectivity and wait for
  a successful directory pull; then enter through the Hub again. Never lengthen
  the permission lease to hide an outage.
- **Wizard doesn't appear:** setup already completed (`getSetup` shows
  `setupDone = true`). Admins can change settings in the portal instead.
- **Deploy rejected as unauthorized:** relink with the exact console origin
  (`--auth`), and check `icp identity principal` matches your console
  principal.

## Operations dashboard

Hub 0.28 adds the signed-in work dashboard. Publish it with Desk 0.15, Assets 0.14, Trust 0.8, Contracts 0.10 and Watch 0.8. Existing older apps appear unavailable until updated. Follow [Operations](HUB-OPERATIONS.md) for definitions, scopes and upgrade checks.


### Operations on a shared TV (Hub 0.29)

After updating Hub and the five Operations sources, open **Operations → Screens**
as a linked active Owner. Open the same Hub at `#/tv` on the display and approve
screens with a Hub-created six-digit profile code, selected sources and either a fixed expiry or until-revoked access. No directory
lane, role assignment or Lunch change is needed. The TV does not use a Hub login.
See [pairing, revocation and coverage](HUB-OPERATIONS.md#a-screen-for-the-team-room).

### Scoped on-call reporting alpha

Hub 0.31.0 and Desk 0.19.0 add supplemental project reporting grants. Upgrade both tested artifacts before configuring Permissions → Desk → Reporting access. Base app roles, directory-only Lunch consumers and global Owner/Admin inheritance are preserved. Follow [the reporting operator guide](../desk/REPORTING.md) for retention and separation of duties; payroll cutover requires a reconciled pilot period.

## Optional OpenTeam directory source

Companies using OpenSaaS can configure Hub → Directory sync → OpenTeam. This is a read-only directory integration, independent of login. Follow the [OpenTeam setup and compatibility guide](OPENTEAM.md), preview conflicts before enabling, and keep existing sources until their ownership has been reconciled. No source is enabled by an upgrade.

### Optional OpenTeam sign-in alongside Okta

An owner can configure the company's OpenTeam backend as a sign-in provider while Okta continues to provision people and groups and to accept sign-ins. Employees and contractors link their existing Hub person once. Start with a ticket link, complete the link in the same browser tab, and check the original ticket and its permissions. Follow the [pilot instructions and Okta migration checks](OPENTEAM.md#openteam-sign-in).

### Hub console entry from connected apps

The **Hub** button in shared navigation uses the person's global Hub role (Hub
0.37.1 / SDK 0.14.1). A company-SSO user who has never linked a passkey needs a
Hub owner to create an invitation under People. Accept that invitation with the
intended passkey; the linked key inherits the existing central role. No new app
administrator list or role override is needed. Preserve the controller recovery
identity. This release does not make company SSO tokens console credentials.

### Additional TV sharing (Hub 0.43)

The Owner who paired a screen can open Operations → Screens → Sharing details to include onboarding/offboarding counts, asset-sale stages and personal Workboard totals from one explicitly selected active Desk administrator. These choices are off on existing approvals until explicitly saved. Personal tasks require Workboard; no task text, names, buyers or amounts are shared. Saving preserves the screen key, source selection and expiry. Reload an existing TV once after this update to load the new renderer. Other owners can revoke the screen but cannot change whose personal totals it shares.

## Open Messaging direct notifications

With Hub 0.50.0 and Desk 0.42.1 or later, a Hub owner can enable private notifications for apps that use the Hub notification lane. An internal Assets sale, for example, sends the buyer the offer link. The buyer signs in to Assets with their usual account.

1. Pair Desk with this Hub and configure its sponsored agent, Open Messaging backend and OpenTeam directory under **Desk → Settings → Open Messaging**. The directory field is labelled **OpenTeam backend for contractors**. Both employees and contractors use that directory for private delivery. See [Desk setup](../desk/INSTALL.md#open-messaging-support-channel).
2. Open **Hub → Settings → Notifications → Open Messaging notifications**, select that Desk and save. Hub asks Desk to verify its agent and OpenTeam connection before enabling delivery. The choice takes effect for new notifications. People can turn Open Messaging DMs on or off in their Hub bell preferences independently of Slack.
3. In **Latest notification deliveries**, check the Open Messaging column. **Sent** means Open Messaging accepted the DM. **Skipped** can indicate an opt-out, missing access or an ambiguous directory match. **Failed** indicates a rejected delivery or exhausted retries. **Unconfirmed** means the send outcome is uncertain. Check the original conversation before contacting the person again.

The bot uses a private conversation with the verified recipient. Reading a DM and opening its link are separate actions. Each application still checks the signed-in person's access. Selecting **Off** stops new deliveries and cancels queued work. A delivery already handed to Desk can finish.

## CrowdStrike Falcon endpoint alerts (alpha)

A Hub owner opens Settings → Notifications → CrowdStrike Falcon and selects the connected internal Desk. Choose the Falcon commercial cloud and enter the tenant CID without its checksum, OAuth client ID and secret from a dedicated Falcon Alerts Read/Write client. Secrets are stored in the Hub backend; controllers, backup operators and the selected Cloud Engine hosting trust boundary apply. Submit credentials only through your authenticated Hub. Disconnect clears the live credentials. Revoke the old client in Falcon when retiring it.

The first sync starts from connection time. The one-minute job processes one page of up to 20 EPP alerts and up to ten pending acknowledgements per run. Larger backlogs take multiple runs. The owner can also use Sync now. Check the last successful import and the connection message after an outage. Disconnecting and reconnecting starts a new import window. Existing Desk tickets remain in internal support.

Choose New, In progress, Reopened or Closed on the alert ticket. To close an active detection, select True Positive, False Positive or Ignored. Desk keeps the change pending until Hub reads the requested state back from Falcon. If another operator changes the detection first, review the refreshed state in Desk before submitting again.

Falcon tickets use the directory identity matching the alert’s UPN or email. When Falcon reports only a local account, a unique Assets assignment identifies the affected employee. A serial from Falcon takes precedence; otherwise Assets checks the hostname against MDM device names, inventory tags and serials, including a complete serial at the end of a managed hostname. When both the login and the inventory match are inconclusive, Desk shows “Affected employee not identified”. Opening a ticket shows the current device assignment with the viewer’s Assets permissions. The originating alert and the private support-team visibility are preserved.
