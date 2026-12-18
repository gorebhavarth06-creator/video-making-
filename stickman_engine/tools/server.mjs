import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_ROOT = path.resolve(__dirname, '..');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8'
};

function getMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return MIME_TYPES[ext] || 'application/octet-stream';
}

export async function startServer({ rootDir = DEFAULT_ROOT, port = 0, host = '127.0.0.1' } = {}) {
  const rootAbs = path.resolve(rootDir);

  const server = http.createServer((req, res) => {
    try {
      const reqUrl = new URL(req.url || '/', `http://${host}`);
      let relPath = decodeURIComponent(reqUrl.pathname);
      if (relPath === '/' || relPath === '') {
        relPath = '/preview.html';
      }

      const stripped = relPath.replace(/^\/+/, '');
      const fileAbs = path.resolve(rootAbs, stripped);

      // Prevent directory traversal outside rootAbs
      const rootWithSep = rootAbs.endsWith(path.sep) ? rootAbs : rootAbs + path.sep;
      if (fileAbs !== rootAbs && !fileAbs.startsWith(rootWithSep)) {
        res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Forbidden');
        return;
      }

      fs.stat(fileAbs, (statErr, stats) => {
        if (statErr || !stats.isFile()) {
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Not Found');
          return;
        }

        const mime = getMimeType(fileAbs);
        const total = stats.size;
        const rangeHeader = req.headers.range;

        if (rangeHeader && rangeHeader.startsWith('bytes=')) {
          const [startStr, endStr] = rangeHeader.replace(/^bytes=/, '').split('-');
          const start = startStr === '' ? Math.max(0, total - Number(endStr)) : Number(startStr);
          const end = endStr === '' ? total - 1 : Math.min(total - 1, Number(endStr));

          if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || start < 0 || end >= total) {
            res.writeHead(416, { 'Content-Range': `bytes */${total}` });
            res.end();
            return;
          }

          res.writeHead(206, {
            'Content-Range': `bytes ${start}-${end}/${total}`,
            'Accept-Ranges': 'bytes',
            'Content-Length': end - start + 1,
            'Content-Type': mime,
            'Cache-Control': 'no-cache'
          });
          fs.createReadStream(fileAbs, { start, end }).pipe(res);
          return;
        }

        res.writeHead(200, {
          'Content-Type': mime,
          'Content-Length': total,
          'Accept-Ranges': 'bytes',
          'Cache-Control': 'no-cache'
        });
        fs.createReadStream(fileAbs).pipe(res);
      });
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(err?.message || 'Internal Server Error');
    }
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => {
      server.off('error', reject);
      resolve();
    });
  });

  const addr = server.address();
  const boundPort = typeof addr === 'object' && addr ? addr.port : port;
  const url = `http://${host}:${boundPort}`;

  const close = () => new Promise((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });

  return { server, port: boundPort, url, close };
}

function parseCliArgs(argv) {
  const args = { port: 3030, root: DEFAULT_ROOT };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--port' && argv[i + 1]) {
      args.port = Number(argv[++i]) || 3030;
    } else if (argv[i] === '--root' && argv[i + 1]) {
      args.root = path.resolve(argv[++i]);
    }
  }
  return args;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const cli = parseCliArgs(process.argv.slice(2));
  const srv = await startServer({ rootDir: cli.root, port: cli.port });
  console.log(`Stickman Engine server listening at ${srv.url}`);
  process.on('SIGINT', async () => {
    await srv.close();
    process.exit(0);
  });
}
