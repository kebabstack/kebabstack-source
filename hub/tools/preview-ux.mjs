// Local fixture server. Never calls or mutates a production backend.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const previewApps = ['assets', 'contracts', 'desk', 'forms', 'trust', 'watch'];
const root = resolve(fileURLToPath(new URL('../dist/', import.meta.url)));
// Ask the OS for a free port for newcomers. Keep the existing review-server default.
const firstRun = process.argv.includes('--start');
const port = Number(process.env.HUB_PREVIEW_PORT || (firstRun ? 0 : 4181));
if (!Number.isInteger(port) || port < 0 || port > 65535) {
  console.error('Set HUB_PREVIEW_PORT to a port number or remove it to use an available port.');
  process.exit(1);
}
export const previewServer = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost'),
      path = decodeURIComponent(url.pathname);
    let file = resolve(root, '.' + (path === '/' ? '/index.html' : path));
    if (!file.startsWith(root + sep)) throw Error('path');
    let data;
    if (path === '/mobile') {
      res.setHeader('content-type', 'text/html');
      res.end(
        '<!doctype html><meta name=viewport content=width=device-width,initial-scale=1><title>Hub mobile preview</title><style>body{margin:0;background:#e5e9e2;display:grid;place-items:center}iframe{width:390px;height:840px;border:0;background:white}</style><iframe title="Hub at 390 pixels" src="/?mobile=1"></iframe>'
      );
      return;
    }
    if (path === '/preview-fixture.js') {
      file = fileURLToPath(new URL('../test/preview-fixture.js', import.meta.url));
      data = await readFile(file);
    } else if (path === '/app-signin') {
      const app = url.searchParams.get('app') || 'assets';
      if (!previewApps.includes(app)) throw Error('app');
      file = resolve(root, '../../' + app + '/dist/index.html');
      let html = await readFile(file, 'utf8');
      html = html.replace(/<script[^>]*src=["'][^"']*app\.js["'][^>]*><\/script>/g, '');
      html = html
        .replace('<head>', '<head><base href="/preview-app/' + app + '/">')
        .replace(/(href|src)="\/(?!\/|preview-app)/g, '$1="/preview-app/' + app + '/');
      data = html.replace(
        '</body>',
        '<script type="module">import{appSignIn}from"./hub-client.js";const s=appSignIn({name:' +
          JSON.stringify(app) +
          ',hubUrl:"https://hub.example.test",navigate:()=>{}});s.ready();document.getElementById("loginBtn").onclick=()=>s.continue();</script></body>'
      );
    } else if (path.startsWith('/preview-app/')) {
      const [, , app, ...parts] = path.split('/');
      if (!previewApps.includes(app)) throw Error('app');
      const appRoot = resolve(root, '../../' + app + '/dist');
      file = resolve(appRoot, parts.join('/'));
      if (!file.startsWith(appRoot + sep)) throw Error('path');
      data = await readFile(file);
    } else {
      data = await readFile(file);
      if (file === resolve(root, 'index.html')) {
        const html = data.toString();
        const a = html.search(/\n\(async \(\) => \{\s*if \(location\.hash === "#\/tv"\)/);
        const b = html.lastIndexOf('</script>');
        // Fail closed if the Hub boot sequence changes. Never start a real actor here.
        if (
          a < 0 ||
          b < a ||
          !html.slice(a, b).includes('await loadLibs()') ||
          html.slice(0, a).includes('await loadLibs()')
        ) {
          res.writeHead(500).end('Hub preview mismatch. Check out matching Hub and fixture files.');
          return;
        }
        data = html.slice(0, a) + '\nimport("./preview-fixture.js");\n' + html.slice(b);
      }
    }
    res.setHeader(
      'Content-Security-Policy',
      "connect-src 'self'; form-action 'none'; object-src 'none'"
    );
    res.setHeader(
      'content-type',
      {
        '.html': 'text/html',
        '.js': 'text/javascript',
        '.css': 'text/css',
        '.svg': 'image/svg+xml',
        '.md': 'text/plain',
      }[extname(file)] || 'application/octet-stream'
    );
    res.setHeader('Cache-Control', 'no-store');
    res.end(data);
  } catch (e) {
    res.statusCode = 404;
    res.end('Not found');
  }
}).listen(port, '127.0.0.1', () => {
  const url = 'http://127.0.0.1:' + previewServer.address().port;
  console.log('Sample-only Hub preview ' + url);
  if (firstRun) {
    console.log('Choose “Local preview · Start here” to explore Operations and Permissions.');
    console.log('No account or deployment. Press Ctrl+C to stop. Next steps in START_HERE.md.');
  }
});
if (firstRun)
  previewServer.on('error', (error) => {
    console.error(
      error.code === 'EADDRINUSE'
        ? 'Port busy. Remove HUB_PREVIEW_PORT and run npm start again for a free port.'
        : 'Cannot start a local server (' + error.code + '). Read START_HERE.md for alternatives.'
    );
    process.exitCode = 1;
  });
