# Product website — static hosting installation

This module publishes only the static marketing website. It is separate from
Kitchen and the application suite. It neither upgrades the suite nor publishes
its source. Target domain: **kebabstack.dev**. Version: **0.7.1**.

## Static hosting

Publish only the generated `dist/` in a dedicated document root. Include
the hidden Apache configuration when supported. Set your own hostname and
canonical URLs before serving a fork. Verify HTTPS, both languages, responsive
navigation, downloads, security headers, redirects and a true 404 response.
Keep a previous build ready for rollback. Keep private files, archives and
provider configuration outside the web root.

## Build and inspect

Use Node.js 22.22.2 or a newer supported version and the repository's pinned
dependencies. Static hosting needs no ICP CLI or identity. The optional legacy
canister recipe uses `icp` 1.4.0 and `@dfinity/static-site@v0.3.3`.

```sh
# repository root
npm ci
cd website
npm ci
npm run build
npm test
npm run preview
```

Review http://127.0.0.1:4177/ and http://127.0.0.1:4177/en/. The preview binds
only to the local machine and applies the same declared security headers.

For 0.7.1, check `/stack.webp` with both themes and inspect each language at
desktop and narrow widths. Scroll the page and verify the header stays visible.
Follow app links, switch Operations views, tick a pilot step and open the
matching Markdown download. Test keyboard controls and the language switch
on homepages and guides. Repeat navigation without JavaScript and verify
the static content is readable. Check the GitHub and SDK destinations. The
reviewed WebP ships with the website, so the normal build needs no Blender.

For a local canister test, use a disposable identity/home and the module's
dedicated gateway port 4180. Do not switch another project's local network or
reuse a production identity. Commands (with that isolated `ICP_HOME` already set):

```sh
icp network start -d
icp deploy -e local --identity anonymous
icp network stop local
```

There is no Motoko application code or persistent business state to migrate.
The static canister's code and uploader are a pinned, matched upstream pair.
The public build includes complete HTML in both languages, local assets,
MIT license, module release notes, pilot checklists, sitemap and domain file.
It excludes the source tree, operator documents, deployment IDs and private data.

## Deploy to the DFINITY Cloud Engine

Do this only for an explicitly authorized production rollout. Obtain the exact
engine subnet, console origin and authorized CLI identity from the operator;
do not infer them from another module's working copy. Provision a **new website
canister**, not a reused Hub, Kitchen, release store or application canister.

1. Review the alpha status, public code links, privacy information and
   publisher notices. Preserve the no-contact policy on all pages and
   downloads. This public build contains no analytics client.
   Infrastructure access logs are separate.
2. Link an identity to the **exact** console origin, following
   [the official Cloud Engine guide](https://skills.internetcomputer.org/.well-known/skills/deploy-to-cloud-engine/SKILL.md).
   Existing valid operator identities can be reused explicitly. Avoid changing
   the global default identity just to deploy this module.
3. Run from `website/`, substituting the authorized identity and actual subnet:

```sh
icp deploy -e ic --identity <AUTHORIZED-IDENTITY> --subnet <ENGINE-SUBNET-ID>
```

4. Retain the generated `.icp/data/mappings/ic.ids.json` **privately** for future
   updates. Check that it contains exactly the intended website canister. Never
   commit it. Open the resulting `https://<WEBSITE-CANISTER-ID>.icp.net` URL.
5. Verify `/`, `/en/`, `/stack.webp`, `/styles.css`, `/app.js`, `/favicon.svg`,
   `/pilot-de.md`, `/pilot-en.md`, `/LICENSE.txt`, `/CHANGELOG.txt`, and
   `/.well-known/ic-domains`. An unknown path must return a real 404.
   Check the served language, version, headers and interactive controls.

No Hub connection,
login or cycle top-up is required by this website. Engine
infrastructure is still billable. Do not treat `icp build` as a deployment.

## Legacy canister custom domain

`public/.well-known/ic-domains` already contains `kebabstack.dev`; the build
retains it and the certified-assets recipe uploads it automatically.

After deployment, use the actual website canister ID:

| DNS name | Type | Value |
| --- | --- | --- |
| `kebabstack.dev` | Provider-supported ALIAS / ANAME / CNAME flattening | `kebabstack.dev.icp1.io` |
| `_canister-id.kebabstack.dev` | TXT | Actual website canister ID, exactly one record |
| `_acme-challenge.kebabstack.dev` | CNAME | `_acme-challenge.kebabstack.dev.icp2.io` |

The apex requires a DNS provider that supports an appropriate alias/flattening
mechanism; an ordinary apex CNAME is not universally supported. Coordinate any
conflicting proxy/certificate configuration **for this domain** with the DNS
operator. Do not modify unrelated domains or security settings.

Validate, then register, using the current official domain service:

```sh
curl -fsS https://icp.net/custom-domains/v1/kebabstack.dev/validate
curl -fsS -X POST https://icp.net/custom-domains/v1/kebabstack.dev
curl -fsS https://icp.net/custom-domains/v1/kebabstack.dev
```

Wait for `registered`, then verify HTTPS, both languages, assets and the domain
declaration at kebabstack.dev. DNS configuration alone does not register the
domain. These commands and records are a procedure, not evidence that any DNS or
registration change has been made. No `www` domain is claimed or configured.

See the [official custom-domain guide](https://skills.internetcomputer.org/.well-known/skills/custom-domains/SKILL.md).

## Legacy canister releases and rollback

Bump `website/package.json`, its lockfile and the explicit `service:version`
metadata in `website/icp.yaml` together; add a dated entry to
`website/CHANGELOG.md`. The build copies that version into all eight pages and serves
the same changelog. Review all claims against current, tested suite features.

Keep the deployed source revision and build hash with the private deployment
record. Build/test a new revision, then use the same production mapping and
authorized identity for an in-place website update. Keep the prior public
artifact so it can be re-synced if needed. Do not use `--mode reinstall` for
routine content changes. Upstream recipe changes need separate review.

This independent static website has no Kitchen recipe and no format-2 suite
rollout. Any future changes to the application suite still follow
`kitchen/INSTALL.md` and its publication/update executor.

## Website privacy

The public build does not ship a tracking script. Keep the restrictive headers
and verify your host’s access log configuration separately.

## Contact settings

The website currently offers no direct contact channel. Keep mail delivery,
forwarding and DNS settings unchanged when publishing this update.
