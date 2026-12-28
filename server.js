import { createServer } from 'node:http';
import { readFileSync, readdirSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { extname } from 'node:path';

const root = new URL('./public/', import.meta.url);
const types = {
  '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript',
  '.webmanifest': 'application/manifest+json', '.webp': 'image/webp', '.png': 'image/png'
};
const files = new Set(readdirSync(root, { recursive: true }).filter(file => types[extname(file)]));
const server = createServer((req, res) => {
  const file = req.url.split('?')[0].slice(1) || 'index.html';
  if (!files.has(file)) {
    res.writeHead(404);
    return res.end();
  }
  res.writeHead(200, { 'Content-Type': types[extname(file)], 'Cache-Control': 'no-cache' });
  res.end(readFileSync(new URL(file, root)));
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
