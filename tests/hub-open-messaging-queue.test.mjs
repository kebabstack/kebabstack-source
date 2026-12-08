import assert from 'node:assert/strict';
import {test} from 'node:test';
import {PocketIc, PocketIcServer} from '@dfinity/pic';
import {identity, idl} from './helpers/oncall.mjs';
import {installMessagingFixture} from './fixtures/open-messaging/provider.mjs';
import {candidateBackend} from './packaged-wasm.mjs';

test('the 201st inbox notice preserves pending work and the Hub reconciles a lost handoff across upgrade by receipt', async () => {
  const server = await PocketIcServer.start();
  const pic = await PocketIc.create(server.getUrl());
  const candidate = candidateBackend('hub');
  const code = 'cd'.repeat(32);
  try {
    const {actor: hub, canisterId} = await pic.setupCanister({
      sender: identity.controller, controllers: [identity.controller],
      wasm: process.env.KEBAB_NOTIFICATION_HUB_BASELINE || candidate,
      idlFactory: await idl('hub/backend/backend.did'),
      environmentVariables: [{name: 'KEBAB_CLAIM_CODE', value: code}],
    });
    const upgrade = () => pic.upgradeCanister({
      sender: identity.controller, canisterId, wasm: candidate,
      upgradeModeOptions: {skip_pre_upgrade: [], wasm_memory_persistence: [{keep: null}]},
    });
    const ok = r => assert.ok(r.ok, r.detail);
    hub.setPrincipal(identity.owner);
    ok(await hub.claimHubWithCode(code, {email: 'owner@example.test', displayName: 'Owner', orgName: 'Fixture'}));
    assert.equal(await hub.addLocalUser('employee@example.test', 'Employee', '', ''), true);
    const [invite] = await hub.createInvite('employee@example.test');
    hub.setPrincipal(identity.employee);
    await hub.claimInvite(invite);
    const push = async (caller, title, email = 'employee@example.test') => {
      hub.setPrincipal(caller);
      ok(await hub.hub_notify({email, title, dedupeKey: title, kind: 'test', url: ''}));
    };
    const cfg = () => { hub.setPrincipal(identity.owner); return hub.getOpenMessagingDeliveryConfig(); };
    const recent = async title => { hub.setPrincipal(identity.owner); return (await hub.listRecentNotifications()).find(n => n.title === title); };
    await push(identity.owner, 'Already in the inbox', 'owner@example.test');
    await upgrade();
    assert.deepEqual((await recent('Already in the inbox')).openMessaging, []);

    const desk = await installMessagingFixture(pic, 'tests/fixtures/open-messaging/ReceiptDesk.mo');
    await desk.actor.configure(canisterId, false);
    hub.setPrincipal(identity.owner);
    const connector = await hub.connectApp({name: 'Desk', canisterId: desk.canisterId.toText(), note: '', lanes: ['notify'],
      access: {mode: 'everyone', groups: [], roles: [], people: []}, tile: []});
    ok(connector);
    ok(await hub.setAppPermissions(connector.id, 0n, {app: 'desk', defaultRole: 'member', people: [], groups: []}));
    const enable = async () => {
      const settings = await cfg();
      return hub.setOpenMessagingDeliveryConfig([connector.id], settings.revision);
    };
    assert.equal((await enable()).ok, false);
    assert.deepEqual((await cfg()).connectorId, []);
    await desk.actor.configure(canisterId, true);
    ok(await enable());
    await desk.actor.configure(canisterId, false);
    assert.equal((await enable()).ok, false, 'reselecting the same Desk verifies current readiness');
    await desk.actor.configure(canisterId, true);

    const key = 'Lost handoff reply';
    await push(desk.canisterId, key);
    const {id} = await recent(key);
    const receipt = () => { hub.setPrincipal(desk.canisterId); return hub.hub_openMessagingDelivery(key); };
    assert.deepEqual(await receipt(), ['queued']);
    // The same recipient receives 201 notices while each source stays below its own rate limit.
    for (let i = 1; i <= 200; i++) await push(i <= 100 ? identity.owner : desk.canisterId, 'Notice ' + i);
    hub.setPrincipal(identity.employee);
    assert.equal((await hub.myNotifications('', 100n)).total, 200n);
    assert.deepEqual(await receipt(), ['queued'], 'eviction leaves the connector receipt and delivery pending');
    await upgrade();
    assert.deepEqual(await receipt(), ['queued'], 'durable queue includes the evicted notice');
    await pic.advanceTime(31_000);
    await pic.tick(100);
    assert.deepEqual(await receipt(), ['unconfirmed'], 'the Hub did not receive the handoff acknowledgement');
    assert.equal(await desk.actor.writes(id), 1n);
    await upgrade();
    // Drain earlier work, then wait for the persisted confirmation deadline.
    await pic.advanceTime(241_000);
    for (let i = 0; i < 24; i++) {
      await pic.tick(100);
      if ((await receipt())[0] === 'sent') break;
      await pic.advanceTime(1_100);
    }
    assert.deepEqual(await receipt(), ['sent']);
    assert.equal(await desk.actor.writes(id), 1n, 'recovery queried the receipt without issuing another delivery');
    await push(desk.canisterId, key);
    assert.deepEqual(await receipt(), ['sent']);
    assert.equal(await desk.actor.writes(id), 1n);
    hub.setPrincipal(identity.owner);
    const history = (await hub.myNotifications('', 100n)).items.find(n => n.title === 'Already in the inbox');
    assert.ok(history, 'the historical inbox entry survives all upgrades');
    assert.deepEqual(await hub.openMessagingNotificationDelivery('', history.id), []);
  } finally {
    await pic.tearDown();
    await server.stop();
  }
});
