#!/usr/bin/env node
import http from 'node:http';
import https from 'node:https';
import { readFile, rename, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { renderDeckPdf } from './pdf-export-core.mjs';
import { ensureLocalTls, protocolFromArgs } from './local-tls.mjs';
import { handleAssetsApi } from './assets-api.mjs';

function readArg(args, name, fallback = '') {
  const inline = args.find((arg) => arg.startsWith(name + '='));
  if (inline) return inline.slice(name.length + 1);
  const index = args.indexOf(name);
  return index >= 0 && index + 1 < args.length ? args[index + 1] : fallback;
}

const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h') || !args.length) {
  console.log('Usage: node serve-pdf-export.mjs --html <deck.html> [--port 5218] [--host 127.0.0.1] [--channel chrome] [--http]');
  console.log('Serves the deck over local HTTPS by default and exposes /api/export/pdf plus in-place /api/save/html.');
  process.exit(args.length ? 0 : 2);
}

const htmlArg = readArg(args, '--html');
if (!htmlArg) {
  console.error('--html is required');
  process.exit(2);
}

const htmlPath = path.resolve(htmlArg);
const root = path.dirname(htmlPath);
const port = Number(readArg(args, '--port', '5218'));
const host = readArg(args, '--host', '127.0.0.1');
const channel = readArg(args, '--channel', '');
const protocol = protocolFromArgs(args) === 'http' ? 'http' : 'https';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.woff2': 'font/woff2',
};

function sendJson(res, status, data) {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  });
  res.end(JSON.stringify(data));
}

async function readJson(req, limit = 12 * 1024 * 1024) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw new Error('Request body too large');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
}

function safeFilePart(text) {
  return String(text || 'presentation')
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80) || 'presentation';
}

const requestHandler = async (req, res) => {
  const requestUrl = new URL(req.url || '/', `${protocol}://${host}:${port}`);
  try {
    if (await handleAssetsApi(req, res, requestUrl, readJson, sendJson)) return;
    if (requestUrl.pathname === '/api/save/html' && req.method === 'GET' && requestUrl.searchParams.has('probe')) {
      return sendJson(res, 200, { ok: true, save: true });
    }
    if (requestUrl.pathname === '/api/save/html' && req.method === 'POST') {
      const body = await readJson(req, 16 * 1024 * 1024);
      if (!body || typeof body.html !== 'string' || !body.html.trim()) return sendJson(res, 400, { error: 'html 不能为空' });
      const target = htmlPath.endsWith('.html') ? htmlPath : root;
      const targetPath = path.extname(target).toLowerCase() === '.html' ? target : path.join(root, 'index.html');
      const temp = `${targetPath}.tmp-${process.pid}-${Date.now()}`;
      try {
        await writeFile(temp, body.html, 'utf8');
        await rename(temp, targetPath);
      } catch (error) {
        try { await unlink(temp); } catch (cleanupError) {}
        throw error;
      }
      return sendJson(res, 200, { ok: true, saved: true, file: path.basename(targetPath), bytes: Buffer.byteLength(body.html) });
    }
    if (requestUrl.pathname === '/api/export/pdf' && req.method === 'GET' && requestUrl.searchParams.has('probe')) {
      return sendJson(res, 200, { ok: true, pdf: true, reading: true });
    }
    if (requestUrl.pathname === '/api/export/pdf' && req.method === 'OPTIONS') {
      res.writeHead(204, { allow: 'GET, POST, OPTIONS', 'cache-control': 'no-store' });
      return res.end();
    }
    if (requestUrl.pathname === '/api/export/pdf' && req.method === 'POST') {
      const body = await readJson(req);
      const pageIds = Array.isArray(body.pageIds) ? body.pageIds.map(String).filter(Boolean) : [];
      if (!pageIds.length) return sendJson(res, 400, { error: 'pageIds 不能为空' });
      const title = body.title || 'presentation';
      const html = typeof body.html === 'string' ? body.html : '';
      const result = await renderDeckPdf({ htmlPath, html, pageIds, title, channel });
      const filename = safeFilePart(title) + '.pdf';
      res.writeHead(200, {
        'content-type': 'application/pdf',
        'content-length': result.bytes.length,
        'content-disposition': `attachment; filename="deck.pdf"; filename*=UTF-8''${encodeURIComponent(filename)}`,
        'cache-control': 'no-store',
      });
      return res.end(result.bytes);
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return sendJson(res, 405, { error: 'Method not allowed' });
    }

    let file;
    if (requestUrl.pathname === '/' || requestUrl.pathname === '/' + path.basename(htmlPath)) {
      file = htmlPath;
    } else {
      const rel = decodeURIComponent(requestUrl.pathname.replace(/^\/+/, ''));
      const candidate = path.resolve(root, rel);
      if (candidate !== root && !candidate.startsWith(root + path.sep)) {
        return sendJson(res, 404, { error: 'Not found' });
      }
      file = candidate;
    }
    try {
      const data = await readFile(file);
      res.writeHead(200, {
        'content-type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
        'cache-control': 'no-store',
      });
      if (req.method === 'HEAD') return res.end();
      return res.end(data);
    } catch (error) {
      return sendJson(res, 404, { error: 'Not found' });
    }
  } catch (error) {
    console.error('[pdf-export]', error);
    return sendJson(res, 500, { error: error?.message || 'Export failed' });
  }
};

let server;
if (protocol === 'https') {
  const tls = ensureLocalTls();
  server = https.createServer({ key: tls.key, cert: tls.cert }, requestHandler);
} else {
  server = http.createServer(requestHandler);
}

server.listen(port, host, () => {
  console.log(`Preview ready: ${protocol}://${host}:${port}/`);
  console.log(`Deck: ${path.basename(htmlPath)}`);
  console.log('In-place save: POST /api/save/html');
});
