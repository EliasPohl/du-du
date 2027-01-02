// Kleiner statischer Server für die Web-Vorschau (mit SPA-Fallback auf index.html). Kann Teile von Dateien schicken wie ein echter Server,
// sonst spielt Safari keine Aufnahme ab.
// Aufruf: node tools/serve-web.mjs [ordner=dist-web] [port=8099]
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import { extname, join, normalize } from 'node:path';

const root = process.argv[2] ?? 'dist-web';
const port = Number(process.argv[3] ?? 8099);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.ogg': 'audio/ogg',
  '.ttf': 'font/ttf', '.json': 'application/json', '.ico': 'image/x-icon' };

http.createServer(async (req, res) => {
  const path = normalize(decodeURIComponent((req.url ?? '/').split('?')[0])).replace(/^(\.\.[/\\])+/, '');
  try {
    const body = await readFile(join(root, path));
    const type = { 'content-type': types[extname(path)] ?? 'application/octet-stream', 'accept-ranges': 'bytes' };
    const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? '');
    if (range && Number(range[1]) < body.length) {
      const from = Number(range[1]), to = Math.min(Number(range[2] || body.length - 1), body.length - 1);
      res.writeHead(206, { ...type, 'content-range': `bytes ${from}-${to}/${body.length}`, 'content-length': to - from + 1 });
      res.end(body.subarray(from, to + 1));
      return;
    }
    res.writeHead(200, { ...type, 'content-length': body.length });
    res.end(body);
  } catch {
    res.writeHead(200, { 'content-type': 'text/html' });
    res.end(await readFile(join(root, 'index.html')));
  }
}).listen(port, () => console.log(`Web-Vorschau: http://localhost:${port}`));
