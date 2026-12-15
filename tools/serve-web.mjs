// Kleiner statischer Server für die Web-Vorschau (mit SPA-Fallback auf index.html).
// Aufruf: node tools/serve-web.mjs [ordner=dist-web] [port=8099]
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import { extname, join, normalize } from 'node:path';

const root = process.argv[2] ?? 'dist-web';
const port = Number(process.argv[3] ?? 8099);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png',
  '.ttf': 'font/ttf', '.json': 'application/json', '.ico': 'image/x-icon' };

http.createServer(async (req, res) => {
  const path = normalize(decodeURIComponent((req.url ?? '/').split('?')[0])).replace(/^(\.\.[/\\])+/, '');
  try {
    const body = await readFile(join(root, path));
    res.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(200, { 'content-type': 'text/html' });
    res.end(await readFile(join(root, 'index.html')));
  }
}).listen(port, () => console.log(`Web-Vorschau: http://localhost:${port}`));
