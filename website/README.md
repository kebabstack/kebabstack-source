# kebabstack product website

Version **0.7.1**. A standalone, bilingual product website intended for
**kebabstack.dev**, suitable for static web hosting.

The German and English homepages introduce Kebabstack to IT teams and Internet
Computer (ICP) developers exploring Open Cloud. Visitors can compare illustrated
app workflows, examine the Hub Operations example and plan a pilot using a
checklist on the page or a Markdown download. The FAQ and guides cover the
Cloud Engine, roles, operating costs and recovery. The examples use synthetic
data. The public [MIT source](https://github.com/kebabstack/kebabstack-source)
and [SDK](https://github.com/kebabstack/kebabstack-source/tree/main/sdk) are
available for evaluation. Kebabstack is an independent alpha project. The documented
installation starts with the source and a terminal.

The product baseline is [14 December 2026](https://github.com/kebabstack/kebabstack-source/tree/b508ae0dd0514184838e6cb78bed04876a305094),
including Hub 0.50.0 and Desk 0.42.1. OpenTeam sign-in, directory imports,
Open Messaging support threads and personal notifications each require setup.
Website releases and app releases have separate version numbers.

To try the Hub with synthetic data, follow the [local quickstart](https://github.com/kebabstack/kebabstack-source/blob/main/START_HERE.md).
Run `npm start` from the suite root. The website preview below serves the marketing pages.

## Work locally

From the repository root, run `npm ci` for the pinned shared test tools. Then:

```sh
cd website
npm ci
npm run build
npm test
npm run preview
```

Open http://127.0.0.1:4177. German is `/` and English is `/en/`. The static
HTML includes the product descriptions. Check language switching and navigation
with JavaScript disabled, then enable it to try the interactive examples and
checklist. No remote fonts, contact forms or hosted demo accounts are needed.

`src/operations.mjs` renders the dedicated Hub Operations work/TV illustration.
`src/scenarios.mjs` contains the bilingual product scenarios and shared example
analytics fixture. `src/content.mjs` contains the page translations; `src/build.mjs` renders the pages.
`public/` holds the shared CSS, progressive enhancement, domain declaration and
certified-assets header configuration. Only the generated `dist/` is published.
No internal operator documentation or repository history is copied into it.
The build copies the root MIT licence and canonical `hub/dist/tokens.css`
byte-for-byte and derives the system dark theme from those tokens. Regenerate
`dist/` from source for each release.
The suite mark comes from `design/brand/registry.json`, product marks from
`design/logos/registry.json`. Never add a parallel logo or palette here.

See [INSTALL](INSTALL.md) for deployment and DNS, [CHANGELOG](CHANGELOG.md) for
release notes, and [content evidence](CONTENT.md) before changing product claims.
There is no application backend, Mops project, SDK copy or suite recipe in this
module; existing application deployments and stable signatures are unaffected.

## Illustration

The checked-in `public/stack.webp` is an original render. The normal website
build copies it as a static file and needs no Blender installation. To prepare
a new render from `website/`, use the command below. Review it against both
themes before replacing the checked-in asset.

```sh
blender -b -t 6 -P art/stack.py -- /tmp/stack.webp 1440 36
```

The script reads the suite mark from `design/brand/registry.json`. Its scene
illustrates the product and carries no hardware specification or performance
claim. Only the rendered WebP goes into the public site.

## Before publication

Check the public links, alpha status and privacy information against the
intended release. Keep both languages, release notes and pilot downloads free
of direct contact links, email addresses and enquiry forms. Publishing the
website leaves application deployments and Marketplace status unchanged.

## Website privacy

This public build includes no analytics client or collection endpoint. The
illustrated Crumbs reports use synthetic data. The browser stores only the
optional appearance preference. Hosting access logs are separate. A hosted
edition may have different privacy settings, described in its footer.

## Persistent application state

The sovereign IT guide explains how Motoko retains data across compatible
upgrades. It uses two test accounts to check access and a per-canister
restore exercise to show what operators still have to reconcile. Separate
snapshots can capture different points in time. Incompatible data changes
still require a migration plan.

## Search and sharing

The homepages link to complete German/English guides for sovereign IT, offboarding
and cookieless analytics. `src/guides.mjs` is their content source; the build emits
all routes, reciprocal metadata, sitemap and structured HTML data. `src/social.mjs`
renders the sharing image from canonical brand/token registries using the pinned
root build dependency. See [search visibility and operator steps](SEARCH.md).

## Shared operations dashboard

The dedicated `#operations` section explains current Desk, Trust, Assets, Contracts
and Watch summaries. A local work/TV switch illustrates source-app follow-up and
separately approved aggregate screens. It reuses the existing accessible scene
controls; both scenes remain readable without JavaScript. This is labelled sample
data, never a public connection to a customer's dashboard. No retained trends,
company-wide health score, Crumbs feed or Forms metrics are implied.
