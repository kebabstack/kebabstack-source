import {execFileSync} from 'node:child_process';
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {identity, idl} from '../../helpers/oncall.mjs';

export async function installMessagingFixture(pic, source = 'tests/fixtures/open-messaging/Provider.mo') {
  const directory = mkdtempSync(join(tmpdir(), 'desk-messaging-'));
  try {
    const mops = resolve('node_modules/.bin/mops');
    const options = {cwd: resolve('desk'), encoding: 'utf8'};
    const moc = execFileSync(mops, ['toolchain', 'bin', 'moc'], options).trim();
    const sources = execFileSync(mops, ['sources'], options).trim().split(/\s+/);
    const wasm = join(directory, 'provider.wasm');
    execFileSync(moc, [...sources, '--idl', resolve(source), '-o', wasm], options);
    const fixture = await pic.setupCanister({
      sender: identity.controller, controllers: [identity.controller], wasm, idlFactory: await idl(join(directory, 'provider.did')),
    });
    fixture.actor.setPrincipal(identity.controller);
    return fixture;
  } finally {
    rmSync(directory, {recursive: true, force: true});
  }
}
