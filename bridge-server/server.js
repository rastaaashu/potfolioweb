/**
 * RastamanOS - Bridge Server
 * Node.js Express server for local file system access
 */
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const http = require('http');
const chokidar = require('chokidar');
const { Server: SocketIO } = require('socket.io');

// Load config
const configPath = path.join(__dirname, 'config.json');
let config = { port: 3847, safeDirs: [], allowedOrigins: ['*'] };
try {
  const raw = fs.readFileSync(configPath, 'utf-8');
  config = { ...config, ...JSON.parse(raw) };
} catch (err) {
  console.warn('[Bridge] Could not read config.json, using defaults:', err.message);
}

const PORT = config.port || 3847;
const SAFE_DIRS = (config.safeDirs || []).map(d => path.resolve(d));

// Path validation - prevent traversal outside safe directories
function isPathSafe(targetPath) {
  if (!targetPath) return false;
  const resolved = path.resolve(targetPath);
  return SAFE_DIRS.some(safe => resolved.startsWith(safe + path.sep) || resolved === safe);
}

function rejectUnsafe(res, targetPath) {
  if (!isPathSafe(targetPath)) {
    res.status(403).json({ error: 'Access denied: path outside safe directories' });
    return true;
  }
  return false;
}

// Express setup
const app = express();
app.use(cors({
  origin: config.allowedOrigins || '*'
}));
app.use(express.json());

const server = http.createServer(app);

// Socket.IO for real-time file watching
const io = new SocketIO(server, {
  cors: { origin: config.allowedOrigins || '*' }
});

// Active watchers per socket
const watchers = new Map();

io.on('connection', (socket) => {
  console.log(`[Bridge] Client connected: ${socket.id}`);

  socket.on('watch', (dirPath) => {
    if (!isPathSafe(dirPath)) {
      socket.emit('error', 'Access denied: path outside safe directories');
      return;
    }
    const resolved = path.resolve(dirPath);
    if (watchers.has(socket.id)) {
      watchers.get(socket.id).close();
    }
    try {
      const watcher = chokidar.watch(resolved, {
        ignoreInitial: true,
        depth: 3,
        ignored: /(^|[\/\\])\../
      });
      watcher.on('all', (event, filePath) => {
        socket.emit('fileChange', { event, path: filePath });
      });
      watchers.set(socket.id, watcher);
      socket.emit('watching', { path: resolved });
    } catch (err) {
      socket.emit('error', `Watch failed: ${err.message}`);
    }
  });

  socket.on('unwatch', () => {
    if (watchers.has(socket.id)) {
      watchers.get(socket.id).close();
      watchers.delete(socket.id);
    }
  });

  socket.on('disconnect', () => {
    if (watchers.has(socket.id)) {
      watchers.get(socket.id).close();
      watchers.delete(socket.id);
    }
    console.log(`[Bridge] Client disconnected: ${socket.id}`);
  });
});

// --- REST Endpoints ---

// Status check
app.get('/status', (req, res) => {
  res.json({
    status: 'ok',
    version: '1.0.0',
    safeDirs: SAFE_DIRS,
    uptime: process.uptime()
  });
});

// List files in a directory
app.get('/files', (req, res) => {
  const dirPath = req.query.path;
  if (!dirPath) return res.status(400).json({ error: 'Missing path parameter' });
  if (rejectUnsafe(res, dirPath)) return;

  const resolved = path.resolve(dirPath);
  fs.readdir(resolved, { withFileTypes: true }, (err, entries) => {
    if (err) return res.status(500).json({ error: err.message });
    const files = entries.map(e => ({
      name: e.name,
      isDirectory: e.isDirectory(),
      path: path.join(resolved, e.name)
    }));
    res.json({ path: resolved, files });
  });
});

// Read a single file
app.get('/file', (req, res) => {
  const filePath = req.query.path;
  if (!filePath) return res.status(400).json({ error: 'Missing path parameter' });
  if (rejectUnsafe(res, filePath)) return;

  const resolved = path.resolve(filePath);
  fs.stat(resolved, (err, stats) => {
    if (err) return res.status(404).json({ error: 'File not found' });
    if (stats.isDirectory()) return res.status(400).json({ error: 'Path is a directory' });
    if (stats.size > 10 * 1024 * 1024) return res.status(413).json({ error: 'File too large (>10MB)' });

    const ext = path.extname(resolved).toLowerCase();
    const textExts = ['.txt', '.js', '.ts', '.json', '.html', '.css', '.md', '.py', '.sh', '.bat', '.yaml', '.yml', '.toml', '.xml', '.csv', '.log', '.env', '.cfg', '.ini'];
    if (textExts.includes(ext)) {
      fs.readFile(resolved, 'utf-8', (err2, content) => {
        if (err2) return res.status(500).json({ error: err2.message });
        res.json({ path: resolved, size: stats.size, content });
      });
    } else {
      res.sendFile(resolved);
    }
  });
});

// Search files by name or content
app.get('/search', (req, res) => {
  const query = (req.query.q || '').toLowerCase();
  const searchPath = req.query.path;
  if (!query) return res.status(400).json({ error: 'Missing q parameter' });
  if (!searchPath) return res.status(400).json({ error: 'Missing path parameter' });
  if (rejectUnsafe(res, searchPath)) return;

  const resolved = path.resolve(searchPath);
  const results = [];
  const maxResults = 100;

  function walkDir(dir, depth) {
    if (depth > 5 || results.length >= maxResults) return;
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch { return; }
    for (const entry of entries) {
      if (results.length >= maxResults) break;
      if (entry.name.startsWith('.')) continue;
      const full = path.join(dir, entry.name);
      if (entry.name.toLowerCase().includes(query)) {
        results.push({ name: entry.name, path: full, isDirectory: entry.isDirectory() });
      }
      if (entry.isDirectory()) {
        walkDir(full, depth + 1);
      }
    }
  }

  walkDir(resolved, 0);
  res.json({ query, results });
});

// Thumbnail / preview for image files
app.get('/thumbnail', (req, res) => {
  const filePath = req.query.path;
  if (!filePath) return res.status(400).json({ error: 'Missing path parameter' });
  if (rejectUnsafe(res, filePath)) return;

  const resolved = path.resolve(filePath);
  const ext = path.extname(resolved).toLowerCase();
  const imageExts = ['.png', '.jpg', '.jpeg', '.gif', '.bmp', '.webp', '.svg', '.ico'];
  if (!imageExts.includes(ext)) {
    return res.status(400).json({ error: 'Not an image file' });
  }

  res.sendFile(resolved, (err) => {
    if (err) res.status(404).json({ error: 'File not found' });
  });
});

// Start server
server.listen(PORT, () => {
  console.log(`[RastamanOS Bridge] Running on http://localhost:${PORT}`);
  console.log(`[Bridge] Safe directories: ${SAFE_DIRS.join(', ') || '(none - configure safeDirs in config.json)'}`);
});
