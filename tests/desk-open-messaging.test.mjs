// The only simulated service is OpenMessaging. Real Desk, Hub and local identities
// exercise the same member Candid interface used on the Cloud Engine.
import assert from 'node:assert/strict';
import {after, before, test} from 'node:test';
import {PocketIc, PocketIcServer} from '@dfinity/pic';
import {identity, setup, unwrap} from './helpers/oncall.mjs';
import {candidateBackend} from './packaged-wasm.mjs';

import {installMessagingFixture} from './fixtures/open-messaging/provider.mjs';

const channel = 'CH-17';
let server;
before(async () => {
  if (process.env.KEBAB_TEST_BUNDLE) {
    process.env.KEBAB_CUSTOMER_WASM = candidateBackend('desk');
  }
  server = await PocketIcServer.start();
});
after(async () => {
  await server?.stop();
});

async function fixture(pic) {
  const c = await setup(pic);
  const {actor: chat, canisterId} = await installMessagingFixture(pic);
  for (const [memberId, name] of [['M-1','employee'],['M-2','beta'],['M-3','alpha']]) {
    await chat.seedPerson({memberId, name, email: name + '@customer.test', active: true}, false);
  }
  const type = (await c.desk.catalog(c.tokens.owner)).find(t => t.enabled && t.approval === 'none');
  const requestType = await c.desk.upsertType(c.tokens.owner, 0n, {...type, name: 'IT help', visibility: 'all', checklist: [], fields: []});
  assert.ok(requestType.ok, requestType.detail);
  const configure = (token = c.tokens.owner, id = channel) => c.desk.configureOpenMessaging(token, canisterId, id, requestType.id);
  const status = async () => (await c.desk.openMessagingStatus(c.tokens.owner))[0];
  const poll = () => c.desk.pollOpenMessaging(c.tokens.owner);
  const progress = async (predicate, message) => {
    for (let i = 0; i < 64; i++) {
      if (i && i % 20 === 0) await c.refresh();
      await poll();
      if (await predicate()) return;
      await pic.advanceTime(1000);
      await pic.tick(8);
    }
    assert.fail(message + ': ' + JSON.stringify(await status(), (_, v) => typeof v === 'bigint' ? String(v) : v));
  };
  const thread = async (root) => (await chat.transcript()).filter(m => m.replyTo === root && m.author === 'A-bot');
  const tickets = () => c.desk.myTickets(c.tokens.employee);
  return {...c, chat, configure, status, poll, progress, thread, tickets, requestType};
}

test('the Desk relay validates private recipients, survives an ambiguous post, and keeps receipts across upgrades', async () => {
  const pic = await PocketIc.create(server.getUrl());
  try {
    const {h, b, chat, desk, configure, tokens} = await fixture(pic);
    // The authenticated OpenTeam backend and OpenMessaging backend are independent.
    const directory = await installMessagingFixture(pic);
    await chat.allowDesk(b.canisterId);
    await directory.actor.allowDesk(b.canisterId);
    const row = (memberId, kind = 'employee') => ({memberId, kind: [kind], active: [true], erased: [false]});
    const people = [row('M-1'), row('M-2', 'contractor'), row('M-3', 'partner')];
    // Approximate the production directory snapshot. The intended people
    // and the archived duplicate below only appear on the fourth page.
    const roster = [...Array.from({length: 656}, (_, i) => ({...row('M-history-' + i), active: [false]})), ...people];
    const names = ['employee','beta','alpha'];
    for (const [i, person] of people.entries()) {
      await directory.actor.seedDirectoryEmail(person.memberId, names[i] + '@customer.test');
    }
    await directory.actor.seedDirectory('A-bot', roster, true);
    unwrap(await configure());
    desk.setPrincipal(h.canisterId);
    assert.equal((await desk.openMessagingNoticeReady()).ok, false, 'a relay without a verified directory cannot be enabled');
    desk.setPrincipal(identity.controller);
    unwrap(await desk.setOpenMessagingDirectory(tokens.owner, [directory.canisterId]));

    // The sale regression exercises the real Hub caller. Here PocketIC uses
    // that caller directly to exercise protocol errors a healthy Hub filters.
    desk.setPrincipal(h.canisterId);
    await directory.actor.setAgentWrite(false);
    assert.equal((await desk.openMessagingNoticeReady()).ok, false, 'a live agent with only read scope cannot promise delivery');
    await directory.actor.setAgentWrite(true);
    unwrap(await desk.openMessagingNoticeReady());
    assert.deepEqual(await desk.openMessagingNoticeStatus(9999n), []);
    const fixtureNotice = {id: 1n, email: 'employee@customer.test', title: 'Destination check', fromApp: 'Assets', url: 'https://assets.example.test/#/offers/9'};
    const relay = fields => desk.deliverOpenMessagingNotice({...fixtureNotice, ...fields});
    const posts = async title => (await chat.transcript()).filter(m => m.text.includes(title));
    assert.equal((await relay({id: 8n, url: 'http://assets.example.test/#/offers/9'})).status, 'failed');
    const partner = await relay({email: 'alpha@customer.test'});
    assert.equal(partner.status, 'skipped', 'directory partner is excluded: ' + partner.detail);
    await directory.actor.seedDirectoryEmail('M-old', 'employee@customer.test');
    await directory.actor.seedDirectory('A-bot', [...roster, {...row('M-old'), active: [false]}], true);
    assert.equal((await relay({id: 2n})).status, 'skipped', 'an archived duplicate blocks recipient inference');
    await directory.actor.seedDirectory('A-bot', roster, true);
    await chat.seedPerson({memberId: 'M-unrelated', name: 'Different account', email: 'employee@customer.test', active: true}, false);
    assert.equal((await relay({id: 3n})).status, 'skipped', 'multiple Messaging accounts with the same email block delivery');
    assert.equal((await posts(fixtureNotice.title)).length, 0);
    await chat.seedPerson({memberId: 'M-unrelated', name: 'Different account', email: 'unrelated@customer.test', active: true}, false);

    const lost = {id: 4n, title: 'Not confirmed by the native API'};
    await chat.loseNextPostResponse('before');
    assert.equal((await relay(lost)).status, 'unconfirmed');
    assert.equal((await relay(lost)).status, 'unconfirmed');
    assert.equal((await desk.openMessagingNoticeStatus(lost.id))[0].status, 'unconfirmed');
    assert.equal((await posts(lost.title)).length, 0, 'uncertainty does not trigger a second send');
    const once = {id: 5n, title: 'One receipt across replay and upgrade'};
    await chat.loseNextPostResponse('after');
    assert.equal((await relay(once)).status, 'sent', 'read-back finds the post after its response was lost');
    await Promise.all([relay(once), relay(once)]);
    assert.equal((await posts(once.title)).length, 1);
    await pic.upgradeCanister({
      sender: identity.controller, canisterId: b.canisterId, wasm: candidateBackend('desk'),
      upgradeModeOptions: {skip_pre_upgrade: [], wasm_memory_persistence: [{keep: null}]},
    });
    assert.equal((await relay(once)).status, 'sent');
    assert.equal((await desk.openMessagingNoticeStatus(once.id))[0].status, 'sent');
    desk.setPrincipal(identity.employee);
    assert.deepEqual(await desk.openMessagingNoticeStatus(once.id), [], 'employees cannot inspect the relay ledger');
    desk.setPrincipal(h.canisterId);
    assert.equal((await relay({...once, email: 'beta@customer.test'})).status, 'failed', 'a notice ID cannot be reassigned');
    assert.equal((await relay(lost)).status, 'unconfirmed');
    assert.equal((await posts(once.title)).length, 1);
    assert.equal((await posts(lost.title)).length, 0);
    const concurrent = {id: 6n, email: 'beta@customer.test', title: 'Concurrent submissions'};
    await Promise.all([relay(concurrent), relay(concurrent)]);
    assert.equal((await relay(concurrent)).status, 'sent');
    const copies = await posts(concurrent.title);
    assert.equal(copies.length, 1);
    assert.equal(copies[0].channelId, 'DM-M-2');
    for (const [i, method] of ['openDm','postMessage'].entries()) {
      const throttled = {id: 10n + BigInt(i), title: 'Native rate limit at ' + method};
      await chat.rateLimitNext(method);
      assert.equal((await relay(throttled)).status, 'retry', 'an explicit native refusal is safe to retry');
      assert.equal((await posts(throttled.title)).length, 0);
      assert.equal((await relay(throttled)).status, 'sent');
      assert.equal((await posts(throttled.title)).length, 1);
    }
  } finally {
    await pic.tearDown();
  }
});

test('an authorized Desk agent follows new help-it roots and reconciles both sides of their threads across an upgrade', async () => {
  const pic = await PocketIc.create(server.getUrl());
  try {
    const c = await fixture(pic);
    const {desk, chat, tokens, progress, thread} = c;
    const previous = await chat.seedMessage('M-1', 'Historical request', '', '');
    for (const unauthorized of ['', tokens.employee, tokens.beta]) {
      assert.equal((await c.configure(unauthorized)).ok, false);
      assert.deepEqual(await desk.openMessagingStatus(unauthorized), []);
      assert.equal((await desk.pollOpenMessaging(unauthorized)).ok, false);
      assert.equal((await desk.pauseOpenMessaging(unauthorized)).ok, false);
    }
    assert.equal((await c.configure()).ok, false, 'missing OpenTeam agent grant');
    await chat.allowDesk(c.b.canisterId);
    assert.equal((await c.configure(tokens.owner, 'CH-wrong')).ok, false);
    unwrap(await c.configure());
    assert.equal((await c.status()).cursor, previous);
    await c.poll();
    assert.deepEqual(await c.tickets(), [], 'registration starts after the last pre-existing root');

    await chat.seedMessage('M-1', 'Via another integration', '', 'integration');
    const root = await chat.seedMessage('M-1', 'Printer upstairs is offline\nSince this morning', '', '');
    await progress(async () => (await c.tickets()).length === 1, 'new root becomes one ticket');
    const [ticket] = await c.tickets();
    const full = async () => (await desk.getTicket(tokens.owner, ticket.id))[0];
    assert.equal(ticket.requester, c.ids.employee);
    assert.equal(ticket.subject, 'Printer upstairs is offline');
    assert.equal(ticket.channel, 'open-messaging');
    assert.equal((await full()).ticket.typeId, c.requestType.id);
    await progress(async () => (await thread(root)).some(m => m.text.includes(ticket.key)), 'ack on the original thread');
    const ack = (await thread(root)).find(m => m.text.includes(ticket.key));
    assert.ok(ack.text.includes('https://desk.customer.test/#/t/' + ticket.id));
    await c.poll();
    assert.equal((await c.tickets()).length, 1);
    assert.equal((await thread(root)).filter(m => m.text.includes('created')).length, 1);

    const inbound = 'I have tried another cable';
    await chat.seedMessage('M-1', inbound, root, '');
    await progress(async () => (await full()).events.some(e => e.kind === 'comment' && e.body === inbound), 'incoming reply');
    unwrap(await desk.addNote(tokens.beta, ticket.id, 'Internal credential investigation'));
    unwrap(await desk.comment(tokens.beta, ticket.id, 'Please try tray two'));
    await progress(async () => (await thread(root)).some(m => m.text.includes('Please try tray two')), 'agent reply');
    await c.poll();
    assert.ok(!(await chat.transcript()).some(m => m.text.includes('Internal credential investigation')));
    assert.equal((await full()).events.filter(e => e.body === inbound).length, 1);
    assert.equal((await thread(root)).filter(m => m.text.includes('Please try tray two')).length, 1);

    await chat.seedPerson({memberId:'M-unrelated', name:'Other reporter', email:'other@elsewhere.test', active:true}, false);
    await chat.seedReaction(root, '✅', 'M-unrelated', true);
    await c.poll();
    assert.notEqual((await full()).ticket.status, 'resolved');
    await chat.seedReaction(root, '✅', 'M-1', true);
    await progress(async () => (await full()).ticket.status === 'resolved', 'requester resolves own request');
    await chat.seedReaction(root, '↩️', 'M-1', true);
    await progress(async () => (await full()).ticket.status === 'open', 'requester reopens own request');

    await chat.setRejectPosts(true);
    unwrap(await desk.comment(tokens.beta, ticket.id, 'Queued before upgrade'));
    await c.poll();
    assert.ok(!(await thread(root)).some(m => m.text.includes('Queued before upgrade')));
    const before = await c.status();
    assert.ok(before.pending > 0n);
    await pic.upgradeCanister({sender: identity.controller, canisterId: c.b.canisterId, wasm: candidateBackend('desk'),
      upgradeModeOptions: {skip_pre_upgrade: [], wasm_memory_persistence: [{keep: null}]}});
    await c.refresh();
    assert.equal((await c.status()).linked, before.linked);
    await chat.setRejectPosts(false);
    await pic.advanceTime(61_000);
    await c.refresh();
    await progress(async () => (await thread(root)).some(m => m.text.includes('Queued before upgrade')), 'pending reply survives upgrade');
    await c.poll();
    assert.equal((await thread(root)).filter(m => m.text.includes('Queued before upgrade')).length, 1);
    assert.equal((await c.tickets()).length, 1);
    assert.equal((await full()).events.filter(e => e.body === inbound).length, 1);

    unwrap(await desk.pauseOpenMessaging(tokens.owner));
    await chat.seedMessage('M-1', 'Another request while paused', '', '');
    await c.poll();
    assert.equal((await c.tickets()).length, 1);
    assert.equal((await c.status()).enabled, false);
  } finally {
    await pic.tearDown();
  }
});

test('an initially empty channel catches up across pages, isolates ambiguous accounts and transfers ticket images', async () => {
  const pic = await PocketIc.create(server.getUrl());
  try {
    const c = await fixture(pic);
    const {desk, chat, tokens, progress} = c;
    await chat.allowDesk(c.b.canisterId);
    unwrap(await c.configure());
    // More than two eight-row pages arrive between reads of an empty channel.
    for (let i = 1; i <= 19; i++) await chat.seedMessage('M-1', 'Backlog ' + i, '', '');
    await progress(async () => (await c.tickets()).length === 19, 'all 19 roots arrive');
    const tickets = await c.tickets();
    assert.equal(new Set(tickets.map(t => t.subject)).size, 19);
    assert.deepEqual(tickets.map(t => t.subject).sort(), Array.from({length:19}, (_, i) => 'Backlog ' + (i+1)).sort());

    // A second verified OpenMessaging record carries a Desk agent's email. Display
    // names and a non-unique email must never link the post to that agent's account.
    await chat.seedPerson({memberId:'M-other',name:'beta',email:'beta@customer.test',active:true}, false);
    const unlinked = await chat.seedMessage('M-other', 'Shared email test', '', '');
    const query = {q:'Shared email test', status:'', queue:'', assignee:'', view:'all'};
    await progress(async () => (await desk.listTickets(tokens.owner, query)).length === 1, 'unlinked ticket');
    const [unknown] = await desk.listTickets(tokens.owner, query);
    assert.notEqual(unknown.requester, c.ids.beta);
    assert.ok(unknown.requester.startsWith('open-messaging:'));
    await progress(async () => (await c.thread(unlinked)).some(m => /not linked/i.test(m.text)), 'identity warning in original thread');
    await chat.seedReaction('MSG-1','✅','M-other',true);
    await c.poll();
    const first = tickets.find(t => t.subject === 'Backlog 1');
    assert.notEqual((await desk.getTicket(tokens.owner, first.id))[0].ticket.status, 'resolved');

    const png = Uint8Array.from([137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82]);
    // Verify byte identity under the original ticket's requester permissions.
    await chat.seedImage('M-1','MSG-1','printer.png',png);
    const full = async () => (await desk.getTicket(tokens.owner, first.id))[0];
    await progress(async () => (await full()).files.some(f => f.name === 'printer.png'), 'chat image imported');
    const incoming = (await full()).files.find(f => f.name === 'printer.png');
    assert.deepEqual(Buffer.from((await desk.fileData(tokens.employee, incoming.id))[0].data), Buffer.from(png));
    const result = await desk.addFile(tokens.beta, first.id, 'desk-reply.png', 'image/png', png);
    assert.ok(result.ok, result.detail);
    await progress(async () => (await c.thread('MSG-1')).some(r => r.attachments.some(f => f.name === 'desk-reply.png')), 'Desk image in the same thread');
    const attachment = (await c.thread('MSG-1')).flatMap(r => r.attachments).find(f => f.name === 'desk-reply.png');
    chat.setPrincipal(c.b.canisterId);
    assert.deepEqual(Buffer.from((await chat.fileChunk(attachment.id,0n))[0]),Buffer.from(png));
    chat.setPrincipal(identity.controller);
    await c.poll();
    assert.equal((await full()).files.length, 2, 'outbound bot file is not imported again');
  } finally {
    await pic.tearDown();
  }
});

test('uncertain delivery is reconciled with the agent receipt; only an admin can release a missing receipt for retry', async () => {
  const pic = await PocketIc.create(server.getUrl());
  try {
    const c = await fixture(pic);
    const {desk, chat, tokens, progress, thread} = c;
    await chat.allowDesk(c.b.canisterId);
    unwrap(await c.configure());
    const root = await chat.seedMessage('M-1', 'Docking station help', '', '');
    await progress(async () => (await c.tickets()).length === 1 && (await c.status()).pending === 0n, 'ack and eyes delivered');
    const [ticket] = await c.tickets();
    const sent = async body => (await thread(root)).filter(m => m.text.includes(body));
    await chat.loseNextPostResponse('after');
    unwrap(await desk.comment(tokens.beta, ticket.id, 'Delivered before lost answer'));
    await progress(async () => (await c.status()).pending === 0n, 'author and receipt confirm prior delivery');
    assert.equal((await sent('Delivered before lost answer')).length, 1);
    assert.deepEqual(await desk.openMessagingDeliveryReview(tokens.owner), []);

    await chat.loseNextPostResponse('before');
    unwrap(await desk.comment(tokens.beta, ticket.id, 'Never reached the room'));
    await progress(async () => (await desk.openMessagingDeliveryReview(tokens.owner)).length === 1, 'uncertain send requires a full-thread review');
    const [review] = await desk.openMessagingDeliveryReview(tokens.owner);
    assert.equal(review.ticket, ticket.id);
    assert.equal(review.root, root);
    assert.equal((await sent('Never reached the room')).length, 0);
    assert.deepEqual(await desk.openMessagingDeliveryReview(tokens.beta), []);
    assert.equal((await desk.retryOpenMessagingDelivery(tokens.beta, review.ticket, review.job)).ok, false);
    assert.equal((await desk.retryOpenMessagingDelivery(tokens.owner, review.ticket + 1n, review.job)).ok, false);
    unwrap(await desk.retryOpenMessagingDelivery(tokens.owner, review.ticket, review.job));
    assert.equal((await desk.retryOpenMessagingDelivery(tokens.owner, review.ticket, review.job)).ok, false);
    await progress(async () => (await sent('Never reached the room')).length === 1, 'approved retry in original thread');
    assert.deepEqual(await desk.openMessagingDeliveryReview(tokens.owner), []);
  } finally {
    await pic.tearDown();
  }
});

test('an explicitly enrolled guest contractor can open and resolve their own ticket through a verified Open Team directory', async () => {
  const pic = await PocketIc.create(server.getUrl());
  try {
    const c = await fixture(pic);
    const {desk, chat, tokens, progress, thread} = c;
    await chat.allowDesk(c.b.canisterId);
    unwrap(await c.configure());
    const {actor: directory, canisterId} = await installMessagingFixture(pic);
    await directory.allowDesk(c.b.canisterId);
    const subject = (memberId, kind, active = true, erased = false) => ({
      memberId, kind: [kind], active: [active], erased: [erased],
    });
    const rows = [
      subject('C-1', 'contractor'), subject('C-2', 'contractor'),
      subject('C-left', 'contractor'), subject('C-inactive', 'contractor', false),
      subject('C-erased', 'contractor', true, true), subject('P-1', 'partner'),
      subject('C-scope', 'contractor'), subject('G-1', 'employee'), subject('A-1', 'agent'),
    ];
    for (const {memberId} of rows) {
      const email = memberId === 'C-1' ? 'owner@customer.test' : memberId + '@external.test';
      await chat.seedPerson({memberId, name: memberId, email, active: true}, true);
    }
    const enrollment = (memberId, isAgent = false, guestAsPartner = false) => ({
      memberId, isGuest: true, isAgent, guestAsPartner,
    });
    await chat.seedEnrollment(enrollment('C-left'), false);
    await chat.seedEnrollment(enrollment('C-scope', false, true), true);
    await chat.seedEnrollment(enrollment('A-1', true), true);
    // Place the requester beyond four 128-person reads, as in a populated tenant.
    const directoryRows = [
      ...rows.filter(r => r.memberId !== 'C-1'),
      ...Array.from({length: 540}, (_, i) => subject('H-' + i, 'employee', false)),
      rows[0],
    ];
    const setProvider = token => desk.setOpenMessagingDirectory(token, [canisterId]);
    assert.deepEqual(await desk.getOpenMessagingDirectory(tokens.owner), []);
    await directory.seedDirectory('A-someone-else', directoryRows, true);
    assert.equal((await setProvider(tokens.owner)).ok, false, 'directory self must match the enrolled Desk agent');
    assert.deepEqual(await desk.getOpenMessagingDirectory(tokens.owner), []);
    await directory.seedDirectory('A-bot', directoryRows, true);
    assert.equal((await setProvider(tokens.employee)).ok, false);
    unwrap(await setProvider(tokens.owner));
    assert.deepEqual(await desk.getOpenMessagingDirectory(tokens.beta), []);
    assert.equal((await desk.getOpenMessagingDirectory(tokens.owner))[0].toText(), canisterId.toText());

    const subjectPrefix = 'Contractor intake';
    for (const id of ['C-left', 'C-inactive', 'C-erased', 'P-1', 'C-scope', 'G-1', 'A-1']) {
      await chat.seedMessage(id, subjectPrefix + ' excluded ' + id, '', '');
    }
    const root = await chat.seedMessage('C-1', subjectPrefix + ' for my headset', '', '');
    const list = () => desk.listTickets(tokens.owner, {q:subjectPrefix, status:'', queue:'', assignee:'', view:'all'});
    await progress(async () => (await list()).some(t => t.subject.endsWith('headset')), 'verified contractor receives a ticket');
    const tickets = await list();
    assert.equal(tickets.length, 1);
    const [ticket] = tickets;
    assert.ok(ticket.requester.startsWith('open-messaging:'));
    assert.notEqual(ticket.requester, c.ids.owner, 'a matching Hub administrator email never grants staff identity');
    await progress(async () => (await thread(root)).some(m => /not linked/i.test(m.text)), 'thread-only access is explicit');
    const full = async () => (await desk.getTicket(tokens.owner, ticket.id))[0];
    await chat.seedReaction(root, '✅', 'C-2', true);
    await chat.seedMessage('C-2', 'I also use this headset', root, '');
    await progress(async () => (await full()).events.some(e => e.body === 'I also use this headset'), 'another contractor can participate');
    assert.notEqual((await full()).ticket.status, 'resolved', 'a different contractor cannot resolve this ticket');
    await chat.seedReaction(root, '✅', 'C-1', true);
    await progress(async () => (await full()).ticket.status === 'resolved', 'original contractor may resolve own ticket');

    await directory.seedDirectory('A-bot', directoryRows, false);
    const delayed = await chat.seedMessage('C-1', subjectPrefix + ' delayed', '', '');
    await progress(async () => Boolean((await c.status()).lastError), 'provider outage is visible to the operator');
    assert.notEqual((await c.status()).cursor, delayed, 'provider outage preserves the pending root');
    await directory.seedDirectory('A-bot', directoryRows, true);
    await progress(async () => (await list()).length === 2, 'restored provider allows the pending root once');

    unwrap(await desk.setOpenMessagingDirectory(tokens.owner, []));
    await chat.seedMessage('C-1', subjectPrefix + ' after disconnect', '', '');
    await chat.seedMessage('M-1', 'Employee after directory disconnect', '', '');
    await progress(async () => (await c.tickets()).some(t => t.subject === 'Employee after directory disconnect'), 'regular members continue');
    assert.equal((await list()).length, 2, 'unverified guest input stays out after disconnect');
  } finally {
    await pic.tearDown();
  }
});
