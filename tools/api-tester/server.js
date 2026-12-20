'use strict';
/**
 * Browser API Tester (development tool, not part of the deployed app).
 *
 *   npm run api-tester      then open http://localhost:4000
 *
 * Serves a page that lists every request of postman/Equb_API_Tests.postman_collection.json,
 * lets you send them one by one (or all), and runs the same Postman test scripts in the
 * browser. Calls to /api/... are forwarded to the Equb backend (default http://127.0.0.1:3000),
 * so the page and the API share one origin and no CORS setup is needed.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '../..');
require(path.join(ROOT, 'node_modules/dotenv')).config({ path: path.join(ROOT, '.env'), quiet: true });

const PORT = Number(process.env.API_TESTER_PORT || 4000);
const TARGET_PORT = Number(process.env.PORT || 3000);
const TARGET_HOST = '127.0.0.1';

const FILES = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/tester.css': ['tester.css', 'text/css; charset=utf-8'],
  '/tester.js': ['tester.js', 'application/javascript; charset=utf-8'],
  '/vendor/chai.js': ['vendor/chai.js', 'application/javascript; charset=utf-8'],
};
const DATA = {
  '/collection.json': path.join(ROOT, 'postman/Equb_API_Tests.postman_collection.json'),
  '/environment.json': path.join(ROOT, 'postman/Equb_Local.postman_environment.json'),
};

function proxy(req, res) {
  const headers = { ...req.headers, host: `${TARGET_HOST}:${TARGET_PORT}` };
  const upstream = http.request({ host: TARGET_HOST, port: TARGET_PORT, method: req.method, path: req.url, headers }, (up) => {
    res.writeHead(up.statusCode, up.headers);
    up.pipe(res);
  });
  upstream.on('error', () => {
    if (!res.headersSent) res.writeHead(502, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: { code: 'BACKEND_DOWN', message: `The Equb server is not running on port ${TARGET_PORT}. Start it with npm start.` } }));
  });
  req.pipe(upstream);
}

const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  if (url.startsWith('/api/')) return proxy(req, res);
  if (req.method !== 'GET') { res.writeHead(405); return res.end(); }
  if (FILES[url]) {
    const [file, type] = FILES[url];
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' });
    return fs.createReadStream(path.join(__dirname, file)).pipe(res);
  }
  if (DATA[url]) {
    if (!fs.existsSync(DATA[url])) { res.writeHead(404); return res.end('Missing ' + DATA[url]); }
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    return fs.createReadStream(DATA[url]).pipe(res);
  }
  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not found');
});

// Local use only: listen on the loopback interface.
server.listen(PORT, '127.0.0.1', () => {
  console.log(`Equb API Tester: http://localhost:${PORT}  (forwarding /api to http://${TARGET_HOST}:${TARGET_PORT})`);
});
