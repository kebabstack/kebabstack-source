// Keep the first visit runnable with Node alone, before npm ci.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFile, stat } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import test from 'node:test';

const root = new URL('../', import.meta.url);

test('the documented start command serves the sample Hub on loopback', { timeout: 15000 }, async (t) => {
  const pkg = JSON.parse(await readFile(new URL('package.json', root), 'utf8'));
  const [node, ...args] = pkg.scripts.start.split(' ');
  assert.equal(node, 'node');
  const server = spawn(process.execPath, args, {
    cwd: root,
    env: { ...process.env, HUB_PREVIEW_PORT: '0' },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  t.after(() => server.kill());
  const lines = createInterface({ input: server.stdout });
  const [line] = await Promise.race([
    once(lines, 'line'),
    once(server, 'exit').then(([code]) => {
      throw Error('Preview exited with code ' + code);
    }),
  ]);
  const url = line.match(/http:\/\/127\.0\.0\.1:\d+$/)?.[0];
  assert.ok(url, line);
  const page = await fetch(url);
  assert.equal(page.status, 200);
  assert.match(page.headers.get('content-security-policy'), /connect-src 'self'/);
  const html = await page.text();
  assert.match(html, /import\("\.\/preview-fixture\.js"\)/);
  assert.doesNotMatch(html, /await loadLibs\(\)/);
  const scripts = [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map((match) => match[1]);
  assert.ok(scripts.includes('./operations.js') && scripts.includes('./permissions.js'));
  for (const path of [...scripts, './sdk/hub-client.js', './preview-fixture.js', './tokens.css']) {
    const target = new URL(path, url);
    assert.equal(target.origin, url);
    const response = await fetch(target, { redirect: 'error' });
    assert.equal(response.status, 200, path);
    const source = await response.text();
    assert.ok(source.length, path);
    if (path === './preview-fixture.js') assert.match(source, /Local preview · Start here/);
  }
  assert.equal((await fetch(url + '/package.json')).status, 404);
});

test('human and agent entry points lead to a guide with working local paths', async () => {
  for (const file of ['README.md', 'AGENTS.md', 'docs/INSTALL.md', 'CONTRIBUTING.md']) {
    const text = await readFile(new URL(file, root), 'utf8');
    assert.match(text, /\]\((?:\.\.\/)?START_HERE\.md\)/, file);
  }
  const guide = await readFile(new URL('START_HERE.md', root), 'utf8');
  for (const [, path] of guide.matchAll(/\]\(([^)#]+)(?:#[^)]*)?\)/g)) {
    if (path.startsWith('https://')) continue;
    assert.ok((await stat(new URL(path, root))).isFile(), path);
  }
});
