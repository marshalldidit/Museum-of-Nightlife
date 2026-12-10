/**
 * Museum server: serves this folder at http://localhost:5173 and runs the
 * comments API.
 *
 *   npm start            (or: node server.js)
 *   PORT=8080 npm start  (another port)
 *
 * Plain Node.js, no dependencies. Comments are saved to data/comments.json.
 */
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir, rename, stat } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { exhibits } from './js/data/exhibits.js';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const PORT = Number(process.env.PORT) || 5173;

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.ogg': 'audio/ogg',
  '.flac': 'audio/flac',
  '.ico': 'image/x-icon',
  '.md': 'text/plain; charset=utf-8',
};

// Never serve these folders to the browser.
const BLOCKED = ['node_modules', '.git', '.github', 'scripts', 'data'];

// ─── Comments API ────────────────────────────────────────────────────────────
//   GET  /api/exhibits/:id/comments   → [{ id, displayName, text, createdAt }]
//   POST /api/exhibits/:id/comments   { name, text } → the saved comment

const DATA_DIR = join(ROOT, 'data');
const COMMENTS_FILE = join(DATA_DIR, 'comments.json');
const EXHIBIT_IDS = new Set(exhibits.map((e) => e.id));
const MAX_NAME = 40;
const MAX_TEXT = 1000;
const SECONDS_BETWEEN_POSTS = 20; // per visitor, to slow down spam

// Load every comment into memory once; write the whole list back after each post.
let comments = await loadComments();
let saveQueue = Promise.resolve();
const lastPostByIp = new Map();

async function loadComments() {
  try {
    return JSON.parse(await readFile(COMMENTS_FILE, 'utf8'));
  } catch (err) {
    if (err.code === 'ENOENT') return []; // no comments yet
    throw err;
  }
}

function saveComments() {
  // Writes happen one at a time, to a temp file that then replaces the real one,
  // so the file is never left half-written.
  saveQueue = saveQueue.then(async () => {
    await mkdir(DATA_DIR, { recursive: true });
    await writeFile(COMMENTS_FILE + '.tmp', JSON.stringify(comments, null, 2));
    await rename(COMMENTS_FILE + '.tmp', COMMENTS_FILE);
  });
  return saveQueue;
}

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

function readJsonBody(req, limitBytes = 10_000) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.setEncoding('utf8');
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > limitBytes) {
        reject(new Error('too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(body || '{}'));
      } catch {
        reject(new Error('bad json'));
      }
    });
    req.on('error', reject);
  });
}

async function handleComments(req, res, exhibitId) {
  if (!EXHIBIT_IDS.has(exhibitId)) return sendJson(res, 404, { error: 'Unknown exhibit' });

  if (req.method === 'GET') {
    const list = comments
      .filter((c) => c.exhibitId === exhibitId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)) // newest first
      .map(({ id, displayName, text, createdAt }) => ({ id, displayName, text, createdAt }));
    return sendJson(res, 200, list);
  }

  if (req.method === 'POST') {
    const ip = req.socket.remoteAddress;
    const last = lastPostByIp.get(ip) ?? 0;
    if (Date.now() - last < SECONDS_BETWEEN_POSTS * 1000) {
      return sendJson(res, 429, { error: 'Please wait a few seconds before posting again.' });
    }

    let body;
    try {
      body = await readJsonBody(req);
    } catch {
      return sendJson(res, 400, { error: 'Could not read your comment.' });
    }

    const displayName = String(body.name ?? '').trim().slice(0, MAX_NAME) || 'Anonymous';
    const text = String(body.text ?? '').trim();
    if (!text) return sendJson(res, 400, { error: 'Please write a comment first.' });
    if (text.length > MAX_TEXT) return sendJson(res, 400, { error: `Comments can be up to ${MAX_TEXT} characters.` });

    const comment = { id: randomUUID(), exhibitId, displayName, text, createdAt: new Date().toISOString() };
    comments.push(comment);
    lastPostByIp.set(ip, Date.now());
    await saveComments();

    const { id, createdAt } = comment;
    return sendJson(res, 201, { id, displayName, text, createdAt });
  }

  res.setHeader('Allow', 'GET, POST');
  return sendJson(res, 405, { error: 'Method not allowed' });
}

// ─── Server ──────────────────────────────────────────────────────────────────

const server = createServer(async (req, res) => {
  try {
    const urlPath = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);

    // API routes first; everything else is a file.
    const match = urlPath.match(/^\/api\/exhibits\/([^/]+)\/comments\/?$/);
    if (match) return await handleComments(req, res, match[1]);
    if (urlPath.startsWith('/api/')) return sendJson(res, 404, { error: 'Not found' });

    let filePath = normalize(join(ROOT, urlPath));
    const relative = filePath.slice(ROOT.length);
    if (!filePath.startsWith(ROOT) || BLOCKED.some((b) => relative === b || relative.startsWith(b + sep))) {
      res.writeHead(403).end('Forbidden');
      return;
    }
    if ((await stat(filePath).catch(() => null))?.isDirectory()) filePath = join(filePath, 'index.html');

    const body = await readFile(filePath);
    res.writeHead(200, {
      'Content-Type': TYPES[extname(filePath).toLowerCase()] ?? 'application/octet-stream',
      'Cache-Control': 'no-cache',
    });
    res.end(body);
  } catch (err) {
    if (err.code === 'ENOENT') res.writeHead(404).end('Not found');
    else {
      console.error(err);
      if (!res.headersSent) res.writeHead(500);
      res.end('Server error');
    }
  }
});

server.listen(PORT, () => console.log(`NYC Nightlife Museum → http://localhost:${PORT}`));