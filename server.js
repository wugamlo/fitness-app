import { createServer } from 'node:http';
import { mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { join } from 'node:path';
import { networkInterfaces } from 'node:os';
import { fileURLToPath } from 'node:url';
import { exercises, plans } from './public/plans.js';

const dataDir = process.env.FITNESS_DATA_DIR || fileURLToPath(new URL('./data/', import.meta.url));
mkdirSync(dataDir, { recursive: true, mode: 0o700 });
const db = new DatabaseSync(join(dataDir, 'fitness.sqlite'));
db.exec('PRAGMA journal_mode = WAL; CREATE TABLE IF NOT EXISTS profile (id INTEGER PRIMARY KEY CHECK(id = 1), revision INTEGER NOT NULL, state TEXT NOT NULL)');
db.prepare('INSERT OR IGNORE INTO profile VALUES (1, 0, ?)').run(JSON.stringify({
  workouts: [], stats: [], draft: null, equipment: ['dumbbells', 'trx', 'handles'], days: [1, 3, 5]
}));
const read = db.prepare('SELECT revision, state FROM profile WHERE id = 1');
const write = db.prepare('UPDATE profile SET state = ?, revision = revision + 1 WHERE id = 1 AND revision = ?');
const assets = new Map([
  ['/', ['index.html', 'text/html']], ['/app.js', ['app.js', 'text/javascript']],
  ['/plans.js', ['plans.js', 'text/javascript']], ['/guides.js', ['guides.js', 'text/javascript']], ['/style.css', ['style.css', 'text/css']]
].map(([path, [file, type]]) => [path, [readFileSync(new URL('./public/' + file, import.meta.url)), type]]));
const poseDir = new URL('./public/poses/', import.meta.url);
for (const file of readdirSync(poseDir).filter(file => file.endsWith('.webp'))) {
  assets.set('/poses/' + file, [readFileSync(new URL(file, poseDir)), 'image/webp']);
}

function validPlanVariants(variants) {
  const isRecord = value => value && typeof value === 'object' && !Array.isArray(value);
  return variants === undefined || (isRecord(variants) && Object.entries(variants).every(([index, lengths]) =>
    Object.hasOwn(plans, index) && /^\d+$/.test(index) && isRecord(lengths) &&
    Object.entries(lengths).every(([length, items]) => ['15', '30'].includes(length) &&
      Array.isArray(items) && items.length >= 1 && items.length <= 20 &&
      items.every(item => item && Object.hasOwn(exercises, item.exercise) &&
        Number.isInteger(item.count) && item.count >= 1 && item.count <= 12))));
}

const server = createServer(async (req, res) => {
  const json = (status, data) => {
    res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(data));
  };
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', "default-src 'self'; frame-ancestors 'none'; base-uri 'none'");
  try {
    const addresses = Object.values(networkInterfaces()).flat().map(entry => entry.address);
    const hostname = new URL('http://' + req.headers.host).hostname;
    if (!['localhost', '127.0.0.1', '[::1]', ...addresses].includes(hostname)) {
      return json(403, { error: 'Use localhost or the local network address shown at startup.' });
    }
    if (req.url === '/api/state') {
      if (req.method === 'GET') {
        const { revision, state } = read.get();
        return json(200, { revision, state: JSON.parse(state) });
      }
      if (req.method !== 'PUT') return json(405, { error: 'Method not allowed' });
      if (req.headers.origin !== 'http://' + req.headers.host ||
          !/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) {
        return json(403, { error: 'Open the app directly to save changes.' });
      }
      let body = '';
      for await (const chunk of req) {
        body += chunk;
        if (Buffer.byteLength(body) > 5_000_000) return json(413, { error: 'Data limit reached.' });
      }
      let payload;
      try { payload = JSON.parse(body); } catch { return json(400, { error: 'Invalid JSON.' }); }
      const { state, revision } = payload || {};
      if (!Number.isSafeInteger(revision) || !state ||
          !['workouts', 'stats', 'equipment', 'days'].every(key => Array.isArray(state[key])) ||
          !validPlanVariants(state.planVariants)) {
        return json(400, { error: 'Invalid workout data.' });
      }
      if (!write.run(JSON.stringify(state), revision).changes) {
        return json(409, { error: 'This data changed on another tab or device. Reload before trying again.' });
      }
      return json(200, { revision: revision + 1 });
    }
    const asset = assets.get(req.url);
    if (req.method !== 'GET' || !asset) return json(404, { error: 'Page not found' });
    const type = asset[1].startsWith('text/') ? asset[1] + '; charset=utf-8' : asset[1];
    res.writeHead(200, { 'Content-Type': type });
    res.end(asset[0]);
  } catch (error) {
    console.error(error);
    if (!res.headersSent) json(500, { error: 'Could not save or load your data.' });
    else res.end();
  }
});

const port = Number(process.env.PORT || 4173);
const host = process.env.HOST || '0.0.0.0';
server.listen(port, host, () => {
  const address = server.address();
  console.log('Home Strength: http://localhost:' + address.port);
  if (host === '0.0.0.0') {
    for (const entries of Object.values(networkInterfaces())) {
      for (const entry of entries) {
        if (entry.family === 'IPv4' && !entry.internal) console.log('Same Wi-Fi: http://' + entry.address + ':' + address.port);
      }
    }
  }
});
