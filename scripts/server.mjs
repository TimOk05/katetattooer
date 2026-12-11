import http from 'node:http';
import path from 'node:path';
import { readFile } from 'node:fs/promises';

const root = path.resolve(process.argv.includes('--dist') ? 'dist' : '.');
const base = '/katetattooer/';
const port = Number(process.env.KATE_PORT || 4317);
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml',
  '.webp': 'image/webp', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8',
};

http.createServer(async (request, response) => {
  try {
    const url = new URL(request.url, 'http://localhost');
    if (url.pathname === '/') {
      response.writeHead(302, { Location: base }).end();
      return;
    }
    const relative = decodeURIComponent(url.pathname.slice(base.length)) || 'index.html';
    const filename = path.resolve(root, relative);
    const isPublic = ['index.html', 'styles.css', 'app.js', 'robots.txt'].includes(relative) || relative.startsWith('assets/');
    if (!url.pathname.startsWith(base) || !isPublic || !filename.startsWith(root + path.sep)) {
      response.writeHead(404).end();
      return;
    }
    const data = await readFile(filename);
    response.writeHead(200, {
      'Content-Type': types[path.extname(filename)] || 'application/octet-stream',
      'X-Robots-Tag': 'noindex, nofollow',
    }).end(data);
  } catch {
    response.writeHead(404).end();
  }
}).listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}${base}`));
