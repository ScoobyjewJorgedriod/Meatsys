import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));

// MIME types
const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

const server = createServer((req, res) => {
  // Log requests
  console.log(`${req.method} ${req.url}`);

  // Default route serves index.html
  let filePath = req.url === '/' ? '/index.html' : req.url;
  
  // For /backend/* routes, serve from backend folder
  if (filePath.startsWith('/backend/')) {
    filePath = filePath.replace('/backend/', '/');
  }

  // Resolve file path (prevent directory traversal)
  const fullPath = join(__dirname, filePath);

  // Read and serve the file
  try {
    const content = readFileSync(fullPath);
    const ext = extname(filePath).toLowerCase();
    const contentType = mimeTypes[ext] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(content);
  } catch (err) {
    // 404 if file not found
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('404 Not Found');
  }
});

// Start server on port 3000
server.listen(3000, '127.0.0.1', () => {
  console.log('Meatsys server listening on http://Mercado Shop.com');
  console.log('Admin panel: http://Mercado Shop.com/backend/');
  console.log('Main app: http://Mercado Shop.com/');
});
