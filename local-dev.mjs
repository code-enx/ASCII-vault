import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');
const LOGOS_VIDEOS_DIR = '/home/enx/Videos/laptop_logos';
const ROOT_VIDEOS_DIR = '/home/enx/Videos';
const PORT = Number(process.env.PORT || 4173);
const HOST = process.env.HOST || '127.0.0.1';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2',
  '.mp4': 'video/mp4',
};

function safeResolve(baseDir, relPath) {
  const clean = path.normalize(decodeURIComponent(relPath)).replace(/^(\.\.[/\\])+/, '');
  const full = path.resolve(baseDir, clean);
  if (!full.startsWith(path.resolve(baseDir) + path.sep) && full !== path.resolve(baseDir)) {
    return null;
  }
  return full;
}

function sendFile(req, res, filePath, isDownload = false) {
  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const noStore = ['.html', '.css', '.js', '.mjs', '.json'].includes(ext);
    const headers = {
      'Content-Type': contentType,
      'Accept-Ranges': 'bytes',
      'Cache-Control': noStore ? 'no-store, no-cache, must-revalidate' : 'public, max-age=3600',
    };

    if (isDownload) {
      headers['Content-Disposition'] = `attachment; filename="${path.basename(filePath)}"`;
    }

    const range = req.headers.range;
    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
      if (!match) {
        res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` });
        res.end();
        return;
      }
      const start = match[1] ? Number(match[1]) : 0;
      const end = match[2] ? Math.min(Number(match[2]), stat.size - 1) : stat.size - 1;
      if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= stat.size) {
        res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` });
        res.end();
        return;
      }
      const chunkSize = end - start + 1;
      res.writeHead(206, {
        ...headers,
        'Content-Range': `bytes ${start}-${end}/${stat.size}`,
        'Content-Length': chunkSize,
      });
      if (req.method === 'HEAD') {
        res.end();
        return;
      }
      fs.createReadStream(filePath, { start, end }).pipe(res);
      return;
    }

    res.writeHead(200, {
      ...headers,
      'Content-Length': stat.size,
    });
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    fs.createReadStream(filePath).pipe(res);
  });
}

const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method not allowed');
    return;
  }

  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;
  const isDownload = url.searchParams.get('download') === '1';

  if (pathname.startsWith('/media/logos/')) {
    const rel = pathname.slice('/media/logos/'.length);
    const target = safeResolve(LOGOS_VIDEOS_DIR, rel);
    if (!target || path.extname(target).toLowerCase() !== '.mp4') {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    sendFile(req, res, target, isDownload);
    return;
  }

  if (pathname.startsWith('/media/root/')) {
    const rel = pathname.slice('/media/root/'.length);
    const target = safeResolve(ROOT_VIDEOS_DIR, rel);
    if (!target || path.extname(target).toLowerCase() !== '.mp4') {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    sendFile(req, res, target, isDownload);
    return;
  }

  const relPublic = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const target = safeResolve(PUBLIC_DIR, relPublic);
  if (!target) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  sendFile(req, res, target, isDownload);
});

server.listen(PORT, HOST, () => {
  console.log(`ASCII-vault running at http://${HOST}:${PORT}`);
});
