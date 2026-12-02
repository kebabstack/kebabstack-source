import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { CanisterCyclesCostSchedule, createIdentity, PocketIc, SubnetStateType } from '@dfinity/pic';
import { identity, idl, setup } from '../../helpers/oncall.mjs';
import { candidateBackend } from '../../packaged-wasm.mjs';
import { installMessagingFixture } from '../open-messaging/provider.mjs';

export const hubKey = createIdentity('openteam-login-hub-origin').getPrincipal();
export const primary = createIdentity('openteam-login-launchpad-origin').getPrincipal();
export const secondHubKey = createIdentity('separate-hub-origin-identity').getPrincipal();
export const issuer = 'https://acme.okta.test';
export const subjectId = 'M-104';
export const employeeEmail = 'employee@customer.test';
export function person(memberId, email, kind = 'employee', active = true) {
  return {
    memberId,
    email,
    kind: [kind],
    active: [active],
    firstName: 'Test',
    lastName: 'Person',
    title: '',
    departmentId: [],
    managerId: [],
    protected: [],
    version: [1n],
    erased: [],
    locale: [],
    avatarHash: [],
  };
}
export const roster = [
  person('M-106', 'beta@customer.test', 'contractor'),
  person('M-107', 'shared@customer.test'),
  person('M-108', 'shared@customer.test', 'employee', false),
  ...Array.from({ length: 630 }, (_, i) =>
    person('archived-' + i, 'old-' + i + '@customer.test', 'employee', false)
  ),
  person(subjectId, employeeEmail),
];

export async function installAuthProvider(pic, targetSubnetId) {
  const tmp = mkdtempSync(join(tmpdir(), 'hub-openteam-auth-'));
  try {
    const cwd = resolve('hub'),
      mops = resolve('node_modules/.bin/mops');
    const moc = execFileSync(mops, ['toolchain', 'bin', 'moc'], { cwd, encoding: 'utf8' }).trim();
    const sources = execFileSync(mops, ['sources'], { cwd, encoding: 'utf8' }).trim().split(/\s+/);
    const wasm = join(tmp, 'provider.wasm');
    execFileSync(moc, [...sources, '--idl', resolve('tests/fixtures/openteam/Provider.mo'), '-o', wasm], {
      cwd,
    });
    const service = await pic.setupCanister({
      sender: identity.controller,
      controllers: [identity.controller],
      wasm,
      targetSubnetId,
      idlFactory: await idl(join(tmp, 'provider.did')),
    });
    service.actor.setPrincipal(identity.controller);
    return service;
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

export async function authFixture(server, { baselineHub, separateProviderSubnet = false } = {}) {
  const pic = await PocketIc.create(server.getUrl(), {
    application: Array.from({ length: separateProviderSubnet ? 2 : 1 }, () => ({
      state: { type: SubnetStateType.New },
      costSchedule: CanisterCyclesCostSchedule.Free,
    })),
  });
  try {
    const old = process.env.KEBAB_REPORTING_HUB_WASM;
    process.env.KEBAB_REPORTING_HUB_WASM =
      baselineHub || process.env.KEBAB_OPENTEAM_WASM || candidateBackend('hub');
    let apps;
    try {
      apps = await setup(pic);
    } finally {
      if (old) process.env.KEBAB_REPORTING_HUB_WASM = old;
      else delete process.env.KEBAB_REPORTING_HUB_WASM;
    }
    let targetSubnetId;
    if (separateProviderSubnet) {
      const home = await pic.getCanisterSubnetId(apps.h.canisterId);
      targetSubnetId = (await pic.getApplicationSubnets()).find((s) => s.id.toText() !== home.toText()).id;
    }
    const source = await installAuthProvider(pic, targetSubnetId);
    const hubIdl = await idl('hub/backend/dist/backend.did');
    const as = (principal) => {
      const actor = pic.createActor(hubIdl, apps.h.canisterId);
      actor.setPrincipal(principal);
      return actor;
    };
    const owner = as(identity.owner),
      signed = as(hubKey);
    const sso = await owner.addSsoProvider({
      name: 'Company Okta',
      kind: 'okta',
      issuer,
      clientId: 'customer',
      clientSecret: 'fixture-secret',
    });
    assert.ok(sso.ok, sso.detail);
    const until = BigInt((await pic.getTime()) + 3_600_000) * 1_000_000n;
    const binding = (memberId = subjectId, p = primary, kind = 'member') => ({
      principal: p.toText(),
      memberId,
      kind,
      expiresAtNs: until,
    });
    await source.actor.configure(roster, 'ok');
    await source.actor.configureSignIn([binding()], [['onboarding-employee', subjectId]]);
    return { ...apps, pic, source, hubIdl, as, owner, signed, sso, binding };
  } catch (error) {
    await pic.tearDown();
    throw error;
  }
}

const rsa = generateKeyPairSync('rsa', { modulusLength: 2048 });
const jwk = { ...rsa.publicKey.export({ format: 'jwk' }), kid: 'test-key', alg: 'RS256', use: 'sig' };
export async function oktaSession(
  f,
  {
    email = employeeEmail,
    verifier = 'v'.repeat(64),
    code = 'single-use-test',
    redirect = 'https://hub.customer.test/',
    providerId = f.sso.id,
    providerIssuer = issuer,
    issuedAgo = 0,
    authenticatedAgo,
  } = {}
) {
  const now = Math.floor((await f.pic.getTime()) / 1000);
  const claims = {
    iss: providerIssuer,
    aud: 'customer',
    sub: 'test-stable-okta-subject',
    iat: now - issuedAgo,
    email,
    email_verified: true,
    nonce: createHash('sha256').update(verifier).digest('base64url'),
  };
  claims.exp = claims.iat + 3600;
  if (authenticatedAgo !== undefined) claims.auth_time = now - authenticatedAgo;
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const head = encode({ alg: 'RS256', kid: jwk.kid }) + '.' + encode(claims);
  const idToken = head + '.' + sign('RSA-SHA256', Buffer.from(head), rsa.privateKey).toString('base64url');
  const api = f.pic.createDeferredActor(f.hubIdl, f.h.canisterId);
  const finish = await api.ssoExchange(providerId, code, redirect, verifier);
  let pending = await f.pic.getPendingHttpsOutcalls(),
    count = 0;
  for (let tick = 0; tick < 100 && count < 3; tick++) {
    if (!pending.length) {
      await f.pic.tick(2);
      pending = await f.pic.getPendingHttpsOutcalls();
    }
    if (!pending.length && count > 0) break;
    if (!pending.length) continue;
    for (const r of pending) {
      const url = new URL(r.url);
      assert.equal(url.origin, providerIssuer);
      let body;
      if (url.pathname.endsWith('/token')) body = { id_token: idToken, access_token: 'local-fixture' };
      else if (url.pathname.endsWith('/keys') || url.pathname.endsWith('/certs')) body = { keys: [jwk] };
      else {
        assert.ok(url.pathname.endsWith('/userinfo'));
        body = { sub: claims.sub, email, email_verified: true };
      }
      await f.pic.mockPendingHttpsOutcall({
        requestId: r.requestId,
        subnetId: r.subnetId,
        response: { type: 'success', statusCode: 200, headers: [], body: Buffer.from(JSON.stringify(body)) },
      });
      count++;
    }
    await f.pic.tick(4);
    pending = await f.pic.getPendingHttpsOutcalls();
  }
  const result = await finish();
  assert.ok(result.ok, result.detail);
  return result;
}

export async function openHelpItTicket(f) {
  const { actor: chat, canisterId } = await installMessagingFixture(f.pic);
  await chat.allowDesk(f.b.canisterId);
  await chat.seedPerson({ memberId: subjectId, name: 'Employee', email: employeeEmail, active: true }, false);
  const type = (await f.desk.catalog(f.tokens.owner)).find((t) => t.approval === 'none' && t.enabled);
  const created = await f.desk.upsertType(f.tokens.owner, 0n, {
    ...type,
    name: 'IT help',
    visibility: 'all',
    checklist: [],
    fields: [],
  });
  assert.ok(created.ok);
  const bound = await f.desk.configureOpenMessaging(f.tokens.owner, canisterId, 'CH-17', created.id);
  assert.ok(bound.ok, bound.detail);
  const root = await chat.seedMessage(subjectId, 'Headset stopped working', '', '');
  for (let i = 0; i < 45; i++) {
    await f.desk.pollOpenMessaging(f.tokens.owner);
    const answer = (await chat.transcript()).find(
      (m) => m.replyTo === root && m.author === 'A-bot' && m.text.includes('/#/t/')
    );
    if (answer) {
      const match = answer.text.match(/https:\/\/desk\.customer\.test\/#\/t\/(\d+)/);
      assert.ok(match);
      return { url: match[0], id: BigInt(match[1]), root };
    }
    await f.pic.advanceTime(1000);
    await f.pic.tick(8);
  }
  assert.fail('no Desk link was posted to the synthetic help-it thread');
}
