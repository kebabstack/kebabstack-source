// Run with KEBAB_PLAYWRIGHT_MODULE as in tests/workspace-layout-browser.mjs.
// Only local fixture origins may load. Hub/Desk use their real frontend and
// PocketIC Wasm. Internet Identity and the Okta identity provider are synthetic.
import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { PocketIcServer } from '@dfinity/pic';
import { Principal } from '@icp-sdk/core/principal';
import {
  authFixture,
  employeeEmail,
  hubKey,
  issuer,
  oktaSession,
  openHelpItTicket,
} from './fixtures/openteam/signin.mjs';
const { chromium } = await import(process.env.KEBAB_PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({ headless: true, channel: 'chrome' });
const server = await PocketIcServer.start();
let f;
const directory = resolve('tests/fixtures/openteam');
function wire(value) {
  if (value instanceof Uint8Array) return { fixtureBytes: Array.from(value) };
  if (value?.toText && typeof value.toText === 'function') return { fixturePrincipal: value.toText() };
  if (Array.isArray(value)) return value.map(wire);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, wire(v)]));
}
try {
  f = await authFixture(server);
  const catalogue = process.env.KEBAB_TEST_BUNDLE;
  const recipes = catalogue
    ? JSON.parse(await readFile(resolve(catalogue, 'index.json'), 'utf8')).recipes
    : [];
  const frontend = (name) => {
    const r = recipes.find((r) => r.id === name);
    if (!r) return resolve(name, 'dist');
    assert.ok(r.frontend.dir.startsWith('recipes/' + name + '/' + r.version + '/' + r.releaseId + '/'));
    return resolve(catalogue, r.frontend.dir.slice('recipes/'.length));
  };
  const deskRoot = frontend('desk'),
    hubRoot = frontend('hub');
  const deskFactory = await readFile(resolve(deskRoot, 'idl.js'), 'utf8');
  const { idlFactory: deskIdl } = await import(
    'data:text/javascript;base64,' + Buffer.from(deskFactory).toString('base64')
  );
  const markup = await readFile(resolve(hubRoot, 'index.html'), 'utf8');
  const factory = markup.match(/^const idlFactory = \(\{ IDL \}\) => \{.*?^\};/ms)?.[0];
  assert.ok(factory, 'Hub frontend includes its generated Candid service');
  const { idlFactory: hubIdl } = await import(
    'data:text/javascript;base64,' + Buffer.from('export ' + factory).toString('base64')
  );
  const hubId = f.h.canisterId.toText(),
    deskId = f.b.canisterId.toText();
  assert.ok(
    (
      await f.owner.setOpenTeamAuthConfig(
        [f.source.canisterId],
        true,
        (await f.owner.openTeamAuthConfig()).revision
      )
    ).ok
  );
  const request = await openHelpItTicket(f);
  const rootOf = { 'hub.customer.test': hubRoot, 'desk.customer.test': deskRoot };
  const codes = new Map(),
    methods = [];
  async function newPage() {
    const ctx = await browser.newContext(),
      p = await ctx.newPage();
    p.setDefaultTimeout(20000);
    await ctx.addInitScript(
      ({ id, key }) => {
        window.testHubId = id;
        window.testHubKey = key;
      },
      { id: hubId, key: hubKey.toText() }
    );
    await ctx.exposeBinding('localCanisterCall', async (_source, canister, signed, method, args) => {
      assert.ok(canister === hubId || canister === deskId);
      if (!/^[a-zA-Z][a-zA-Z0-9_]*$/.test(method)) throw Error('Invalid fixture method');
      methods.push(method);
      if (canister === hubId && method === 'ssoExchange') {
        const [providerId, code, redirect, verifier] = args,
          auth = codes.get(code);
        assert.ok(auth, 'known and unconsumed test authorization');
        assert.equal(auth.redirect, redirect);
        assert.equal(createHash('sha256').update(verifier).digest('base64url'), auth.challenge);
        codes.delete(code);
        return wire(await oktaSession(f, { email: employeeEmail, providerId, code, redirect, verifier }));
      }
      const actor = f.pic.createActor(canister === hubId ? hubIdl : deskIdl, Principal.fromText(canister));
      actor.setPrincipal(signed ? hubKey : Principal.anonymous());
      return wire(await actor[method](...args));
    });
    await ctx.route('**/*', async (route) => {
      const u = new URL(route.request().url());
      if (u.origin === issuer && u.pathname.endsWith('/authorize')) {
        const redirect = u.searchParams.get('redirect_uri'),
          challenge = u.searchParams.get('code_challenge'),
          state = u.searchParams.get('state');
        assert.equal(new URL(redirect).origin, 'https://hub.customer.test');
        assert.ok(state && challenge);
        const code = randomUUID();
        codes.set(code, { redirect, challenge });
        const target = new URL(redirect);
        target.searchParams.set('state', state);
        target.searchParams.set('code', code);
        return route.fulfill({ status: 302, headers: { location: target.href } });
      }
      const root = rootOf[u.hostname];
      if (!root) return route.abort();
      const relative = u.pathname.slice(1) || 'index.html',
        file = resolve(root, relative);
      if (!file.startsWith(root + sep)) return route.abort();
      let bytes;
      try {
        bytes = await readFile(
          relative === 'agent-bundle.js' ? resolve(directory, 'browser-agent.mjs') : file
        );
      } catch {
        return route.fulfill({ status: 404, body: '' });
      }
      const ext = extname(file),
        types = {
          '.html': 'text/html',
          '.js': 'text/javascript',
          '.css': 'text/css',
          '.svg': 'image/svg+xml',
          '.png': 'image/png',
          '.json': 'application/json',
        };
      if (ext === '.html' || relative === 'app.js')
        bytes = Buffer.from(
          bytes
            .toString()
            .replaceAll('__HUB_URL__', 'https://hub.customer.test')
            .replaceAll('__BACKEND_CANISTER_ID__', u.hostname.startsWith('hub.') ? hubId : deskId)
        );
      return route.fulfill({ contentType: types[ext] || 'application/octet-stream', body: bytes });
    });
    return { p, ctx };
  }
  async function start(p) {
    await p.goto(request.url);
    await p.locator('#loginBtn').click();
    await p.waitForURL('https://hub.customer.test/**');
  }
  async function checkDestination(p) {
    await p.waitForURL(request.url);
    await p.locator('#tSubject').filter({ hasText: 'Headset stopped working' }).waitFor();
    assert.equal(await p.evaluate(() => sessionStorage.getItem('ks-return')), null);
    assert.ok(!p.url().includes('uht='));
  }
  const first = await newPage();
  await start(first.p);
  await first.p.locator('#otLoginStart').click();
  await first.p.locator('#otLoginProof [data-provider]').click();
  await first.p.locator('#otLoginCode').fill('invalid-one-time-code');
  await first.p.locator('#otLoginSubmit').click();
  await first.p.locator('#otLoginCode:focus').waitFor();
  assert.equal(
    new URL(first.p.url()).origin,
    'https://hub.customer.test',
    'invalid code cannot open the target ticket'
  );
  await first.p.locator('#otLoginCode').fill('onboarding-employee');
  await first.p.locator('#otLoginSubmit').click();
  await checkDestination(first.p);
  assert.ok(methods.includes('linkOpenTeam'));
  await first.ctx.close();
  const fresh = await newPage();
  await start(fresh.p);
  await fresh.p.locator('#otLoginStart').click();
  await checkDestination(fresh.p);
  await fresh.ctx.close();
  assert.ok(methods.filter((x) => x === 'signInOpenTeam').length >= 2);
  assert.ok(
    (
      await f.owner.setOpenTeamAuthConfig(
        [f.source.canisterId],
        false,
        (await f.owner.openTeamAuthConfig()).revision
      )
    ).ok
  );
  const fallback = await newPage();
  await start(fallback.p);
  await fallback.p.locator('#ssoButtons button').filter({ hasText: 'Company Okta' }).click();
  await checkDestination(fallback.p);
  await fallback.ctx.close();
  console.log(
    'PASS real Chromium: help-it thread link → fresh Okta + OpenTeam enrollment → original ticket; returning OpenTeam sign-in; independent Okta fallback.'
  );
} finally {
  await f?.pic.tearDown();
  await server.stop();
  await browser.close();
}
