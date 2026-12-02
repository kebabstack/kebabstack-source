import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { PocketIcServer, createIdentity } from '@dfinity/pic';
import { identity } from './helpers/oncall.mjs';
import { candidateBackend } from './packaged-wasm.mjs';
import {
  authFixture,
  installAuthProvider,
  employeeEmail,
  oktaSession,
  openHelpItTicket,
  person,
  primary,
  roster,
  secondHubKey,
  subjectId,
} from './fixtures/openteam/signin.mjs';

let server;
before(async () => {
  server = await PocketIcServer.start();
});
after(async () => {
  await server?.stop();
});
const yes = (result) => assert.equal(result.ok, true, result.detail);
const no = (result) => assert.equal(result.ok, false, result.detail);
async function enable(f) {
  yes(
    await f.owner.setOpenTeamAuthConfig(
      [f.source.canisterId],
      true,
      (await f.owner.openTeamAuthConfig()).revision
    )
  );
}
async function startDesk(f, session, id) {
  const ticket = await f.signed.mintAppTicket(session, f.conn.tileId);
  yes(ticket);
  const [login] = await f.desk.loginWithTicket(ticket.ticket);
  assert.ok(login);
  assert.equal(login.role, 'requester');
  const [request] = await f.desk.getTicket(login.token, id);
  assert.ok(request);
  assert.equal(request.ticket.requester, f.ids.employee);
  assert.deepEqual(await f.desk.loginWithTicket(ticket.ticket), [], 'app handoff is single-use');
}
async function run(fn, options) {
  const f = await authFixture(server, options);
  try {
    await fn(f);
  } finally {
    await f.pic.tearDown();
  }
}

test('OpenTeam self-enrollment requires fresh company proof and the correct one-time code; the same person opens the help-it ticket', () =>
  run(async (f) => {
    await enable(f);
    const [initial] = await f.owner.getAppPermissions(f.conn.id);
    yes(
      await f.owner.setAppPermissions(f.conn.id, initial.revision, {
        ...initial.policy,
        people: [{ id: f.ids.beta, role: 'agent' }],
      })
    );
    await f.refresh();
    const request = await openHelpItTicket(f);
    const other = await oktaSession(f, { email: 'alpha@customer.test' }),
      handoff = await f.owner.mintAppTicket(other.token, f.conn.tileId);
    yes(handoff);
    const [otherDesk] = await f.desk.loginWithTicket(handoff.ticket);
    assert.equal(otherDesk.role, 'requester');
    assert.deepEqual(
      await f.desk.getTicket(otherDesk.token, request.id),
      [],
      'owning a valid company session and knowing a help-it URL do not grant access'
    );
    assert.deepEqual(
      await f.signed.myAccess().then((r) => r.email),
      [],
      'Hub-origin passkey starts unlinked'
    );
    const unlinked = await f.signed.signInOpenTeam();
    no(unlinked);
    assert.equal(unlinked.needsLink, true);
    const okta = await oktaSession(f);
    no(await f.signed.linkOpenTeam('', 'wrong-code', okta.token));
    no(await f.signed.linkOpenTeam('', 'onboarding-employee', ''));
    const linked = await f.signed.linkOpenTeam('', 'onboarding-employee', okta.token);
    yes(linked);
    assert.equal(linked.email, employeeEmail);
    assert.deepEqual((await f.signed.myAccess()).email, [], 'OpenTeam never installs a console passkey');
    const links = await f.owner.openTeamAuthLinks();
    assert.ok(links.some((l) => l.memberId === subjectId && l.pid === f.ids.employee && l.linked));
    await startDesk(f, linked.token, request.id);
    assert.ok(await f.signed.ssoLogout(linked.token));
    assert.deepEqual(await f.signed.portalWhoami(linked.token), []);
    const resumed = await f.signed.signInOpenTeam();
    yes(resumed);
    await startDesk(f, resumed.token, request.id);
    no(await f.as(secondHubKey).signInOpenTeam());
    const outstanding = await f.signed.mintAppTicket(resumed.token, f.conn.tileId);
    yes(outstanding);
    const cookie = await f.signed.mintSuiteLogin(resumed.token);
    yes(cookie);
    yes(await f.owner.revokeOpenTeamLink(subjectId, (await f.owner.openTeamAuthConfig()).revision));
    assert.deepEqual(
      await f.desk.loginWithTicket(outstanding.ticket),
      [],
      'revocation invalidates an unspent ticket'
    );
    const deskCaller = f.pic.createActor(f.hubIdl, f.h.canisterId);
    deskCaller.setPrincipal(f.b.canisterId);
    no(await deskCaller.redeemSuiteLogin(cookie.token));
    no(await f.signed.signInOpenTeam());
    no(await f.signed.mintAppTicket(resumed.token, f.conn.tileId));
    assert.equal(
      (await f.owner.portalWhoami(okta.token))[0].email,
      employeeEmail,
      'independent Okta session remains usable'
    );
    assert.equal(
      (await f.owner.myAccess()).email[0],
      'owner@customer.test',
      'owner console passkey remains linked'
    );
  }));

test('OpenTeam verifies the active member, one human primary binding, account match and Okta proof age', () =>
  run(async (f) => {
    await enable(f);
    const okta = await oktaSession(f);
    const codes = [
      ['code-for-another-member', 'M-106'],
      ['correct-code', subjectId],
    ];
    await f.source.actor.configureSignIn([f.binding(), f.binding('M-106', secondHubKey)], codes);
    no(await f.signed.linkOpenTeam(subjectId, 'code-for-another-member', okta.token));
    const invalidBindingCases = [
      [f.binding(subjectId, primary, 'connector')],
      [f.binding(subjectId, primary, 'agent')],
      [{ ...f.binding(), expiresAtNs: 1n }],
      [f.binding(), f.binding(subjectId, secondHubKey)],
    ];
    for (const bindings of invalidBindingCases) {
      await f.source.actor.configureSignIn(bindings, codes);
      no(await f.signed.linkOpenTeam(subjectId, 'correct-code', okta.token));
    }
    await f.source.actor.configureSignIn([f.binding()], codes);
    for (const record of [
      person(subjectId, employeeEmail, 'partner'),
      person(subjectId, employeeEmail, 'employee', false),
      { ...person(subjectId, employeeEmail), erased: [true] },
    ]) {
      await f.source.actor.configure([record], 'ok');
      no(await f.signed.linkOpenTeam(subjectId, 'correct-code', okta.token));
    }
    await f.source.actor.configure([person(subjectId, 'another@customer.test')], 'ok');
    no(await f.signed.linkOpenTeam(subjectId, 'correct-code', okta.token));
    await f.source.actor.configure([...roster, person('M-duplicate', employeeEmail)], 'ok');
    no(await f.signed.linkOpenTeam('', 'correct-code', okta.token));
    await f.source.actor.configure(roster, 'ok');
    await f.pic.advanceTime(11 * 60 * 1000);
    no(await f.signed.linkOpenTeam(subjectId, 'correct-code', okta.token));
    assert.equal((await f.owner.openTeamAuthLinks()).filter((l) => l.linked).length, 0);
  }));

test('a newly issued Hub session accepts only recent signed Okta claim times as enrollment proof', () =>
  run(async (f) => {
    await enable(f);
    for (const age of [{ issuedAgo: 720 }, { authenticatedAgo: 720 }, { authenticatedAgo: -180 }]) {
      const proof = await oktaSession(f, age);
      assert.equal(
        (await f.signed.portalWhoami(proof.token))[0].active,
        true,
        'ordinary company sign-in still succeeds'
      );
      no(await f.signed.linkOpenTeam(subjectId, 'onboarding-employee', proof.token));
    }
    const proof = await oktaSession(f, { issuedAgo: 5, authenticatedAgo: 30 });
    yes(await f.signed.linkOpenTeam(subjectId, 'onboarding-employee', proof.token));
  }));
test('a later owner disable request wins over a pending check of the selected provider', () =>
  run(
    async (f) => {
      const deferred = f.pic.createDeferredActor(f.hubIdl, f.h.canisterId);
      deferred.setPrincipal(identity.owner);
      const { revision } = await f.owner.openTeamAuthConfig();
      const enabling = await deferred.setOpenTeamAuthConfig([f.source.canisterId], true, revision);
      await f.pic.tick(1); // The owner request has started; the provider reply must cross subnet boundaries.
      const disabling = await deferred.setOpenTeamAuthConfig([], false, revision);
      await f.pic.tick(15);
      yes(await disabling());
      no(await enabling());
      assert.equal((await f.owner.openTeamAuthConfig()).enabled, false);
      await enable(f);
      no(await f.owner.setOpenTeamAuthConfig([f.source.canisterId], false, revision), 'stale tab');
      const active = await f.owner.openTeamAuthConfig();
      no(await f.owner.setOpenTeamAuthConfig([], false, active.revision));
      no(await f.owner.setOpenTeamAuthConfig([f.b.canisterId], false, active.revision));
      yes(await f.owner.setOpenTeamAuthConfig([f.source.canisterId], false, active.revision));
      yes(await f.owner.setOpenTeamAuthConfig([], false, (await f.owner.openTeamAuthConfig()).revision));
      assert.deepEqual((await f.owner.openTeamAuthConfig()).provider, []);
    },
    { separateProviderSubnet: true }
  ));

test('owner approvals and revocations cannot pass from a removed provider to the same member ID in another tenant', () =>
  run(async (f) => {
    await enable(f);
    const original = (await f.owner.openTeamAuthConfig()).revision;
    yes(await f.owner.approveOpenTeamLink(subjectId, f.ids.employee, original));
    yes(await f.owner.setOpenTeamAuthConfig([f.source.canisterId], false, original));
    yes(await f.owner.setOpenTeamAuthConfig([], false, (await f.owner.openTeamAuthConfig()).revision));
    const replacement = await installAuthProvider(f.pic);
    await replacement.actor.configure(roster, 'ok');
    await replacement.actor.configureSignIn([f.binding()], []);
    yes(
      await f.owner.setOpenTeamAuthConfig(
        [replacement.canisterId],
        true,
        (await f.owner.openTeamAuthConfig()).revision
      )
    );
    const current = (await f.owner.openTeamAuthConfig()).revision;
    assert.notEqual(current, original);
    assert.deepEqual(await f.owner.openTeamAuthLinks(), []);
    no(await f.owner.approveOpenTeamLink(subjectId, f.ids.employee, original));
    yes(await f.owner.approveOpenTeamLink(subjectId, f.ids.employee, current));
    no(await f.owner.revokeOpenTeamLink(subjectId, original));
    assert.ok(
      (await f.owner.openTeamAuthLinks()).some((l) => l.memberId === subjectId && l.pid === f.ids.employee)
    );
    yes(await f.owner.revokeOpenTeamLink(subjectId, current));
    assert.deepEqual(await f.owner.openTeamAuthLinks(), []);
  }));

test('explicit owner approval is bound to the target person, and upstream revocation or rotation prevents fresh sign-in', () =>
  run(async (f) => {
    await enable(f);
    yes(
      await f.owner.approveOpenTeamLink(
        subjectId,
        f.ids.employee,
        (await f.owner.openTeamAuthConfig()).revision
      )
    );
    no(await f.signed.linkOpenTeam('', 'onboarding-employee', ''));
    const first = await f.signed.linkOpenTeam(subjectId, 'onboarding-employee', '');
    yes(first);
    const suite = await f.signed.mintSuiteLogin(first.token);
    yes(suite);
    await f.source.actor.configureSignIn([f.binding(subjectId, secondHubKey)], []);
    no(await f.signed.signInOpenTeam());
    await f.pic.advanceTime(6 * 60 * 1000);
    no(await f.signed.mintAppTicket(first.token, f.conn.tileId));
    const deskCaller = f.pic.createActor(f.hubIdl, f.h.canisterId);
    deskCaller.setPrincipal(f.b.canisterId);
    no(await deskCaller.redeemSuiteLogin(suite.token));
    await f.source.actor.configureSignIn([f.binding()], []);
    yes(await f.signed.signInOpenTeam());
    yes(
      await f.owner.setOpenTeamAuthConfig(
        [f.source.canisterId],
        false,
        (await f.owner.openTeamAuthConfig()).revision
      )
    );
    no(await f.signed.signInOpenTeam());
    assert.deepEqual((await f.signed.myAccess()).email, []);
  }));

test(
  'populated Hub upgrade retains Lunch, an existing help-it request, Okta and independent Desk permissions before onboarding OpenTeam',
  { skip: !process.env.KEBAB_OPENTEAM_BASELINE },
  async () => {
    const f = await authFixture(server, { baselineHub: process.env.KEBAB_OPENTEAM_BASELINE });
    try {
      const lunchKey = createIdentity('openteam-login-lunch').getPrincipal(),
        lunch = f.as(lunchKey);
      yes(
        await f.owner.connectApp({
          name: 'Lunch',
          canisterId: lunchKey.toText(),
          note: 'Synthetic local fixture',
          lanes: ['identity'],
          access: { mode: 'everyone', groups: [], roles: [], people: [] },
          tile: [],
        })
      );
      const okta = await oktaSession(f),
        request = await openHelpItTicket(f);
      const before = await lunch.team_members(),
        policy = (await f.owner.getAppPermissions(f.conn.id))[0].policy;
      assert.ok(before.length >= 3);
      await startDesk(f, okta.token, request.id);
      await f.pic.upgradeCanister({
        sender: identity.controller,
        canisterId: f.h.canisterId,
        wasm: process.env.KEBAB_OPENTEAM_WASM || candidateBackend('hub'),
        upgradeModeOptions: { skip_pre_upgrade: [], wasm_memory_persistence: [{ keep: null }] },
      });
      assert.equal(
        (await f.owner.openTeamAuthConfig()).enabled,
        false,
        'upgrades do not silently enable a new auth provider'
      );
      assert.deepEqual(await lunch.team_members(), before);
      assert.deepEqual((await f.owner.getAppPermissions(f.conn.id))[0].policy, policy);
      assert.equal((await f.desk.whoami(f.tokens.beta))[0].role, 'agent');
      await startDesk(f, okta.token, request.id);
      await enable(f);
      no(await f.signed.linkOpenTeam('', 'onboarding-employee', okta.token)); // Legacy sessions have no recorded provider identity.
      const fresh = await oktaSession(f);
      yes(await f.signed.linkOpenTeam('', 'onboarding-employee', fresh.token));
      await startDesk(f, (await f.signed.signInOpenTeam()).token, request.id);
    } finally {
      await f.pic.tearDown();
    }
  }
);
