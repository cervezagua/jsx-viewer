#!/usr/bin/env node

const http = require('http');
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');

// Parse arguments
const args = process.argv.slice(2);
if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
  console.log('Usage: jsx-view <file.jsx>');
  console.log('       jsx-view --port 3000 <file.jsx>');
  console.log('');
  console.log('Opens a .jsx/.tsx/.js/.ts file in the browser with syntax highlighting.');
  process.exit(args.length === 0 ? 1 : 0);
}

let port = 0;
let filePath = null;

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--port' && args[i + 1]) {
    port = parseInt(args[i + 1], 10);
    i++;
  } else {
    filePath = args[i];
  }
}

if (!filePath) {
  console.error('Error: No file specified.');
  process.exit(1);
}

// Resolve file path
filePath = path.resolve(filePath);

if (!fs.existsSync(filePath)) {
  console.error('Error: File not found: ' + filePath);
  process.exit(1);
}

// Read files
let fileContent;
try {
  fileContent = fs.readFileSync(filePath, 'utf-8');
  // Strip BOM
  if (fileContent.charCodeAt(0) === 0xFEFF) fileContent = fileContent.slice(1);
} catch (err) {
  console.error('Error reading file: ' + err.message);
  process.exit(1);
}

const viewerPath = path.join(__dirname, 'viewer.html');
let viewerHtml;
try {
  viewerHtml = fs.readFileSync(viewerPath, 'utf-8');
} catch (err) {
  console.error('Error: viewer.html not found at ' + viewerPath);
  process.exit(1);
}

// Inject content into viewer HTML
const filename = path.basename(filePath);
// Escape '<' so a literal </script> in the file can't end the injected tag
const injection = '<script>window.__JSX_CONTENT = ' +
  JSON.stringify({ filename, content: fileContent }).replace(/</g, '\\u003c') +
  ';</script>';

// Function replacer so '$&', "$'" etc. in the file aren't treated as patterns
viewerHtml = viewerHtml.replace('<!-- INJECTED_CONTENT -->', function() { return injection; });

// Scripts viewer.html loads for Render mode
const VENDOR_FILES = {
  '/vendor/react.bundle.js': path.join(__dirname, 'vendor', 'react.bundle.js'),
  '/vendor/babel.min.js': path.join(__dirname, 'vendor', 'babel.min.js')
};

// Start server
const server = http.createServer(function(req, res) {
  const urlPath = req.url.split('?')[0];

  if (urlPath === '/' || urlPath === '/index.html') {
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store'
    });
    res.end(viewerHtml);
    return;
  }

  const vendorPath = VENDOR_FILES[urlPath];
  if (vendorPath) {
    fs.readFile(vendorPath, function(err, data) {
      if (err) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Could not read ' + urlPath);
        return;
      }
      res.writeHead(200, {
        'Content-Type': 'text/javascript; charset=utf-8',
        'Cache-Control': 'max-age=3600'
      });
      res.end(data);
    });
    return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Not found');
});

server.listen(port, '127.0.0.1', function() {
  const addr = server.address();
  const url = 'http://127.0.0.1:' + addr.port;
  console.log('JSX Viewer serving: ' + filename);
  console.log('Open: ' + url);

  // Open in default browser
  const platform = process.platform;
  if (platform === 'win32') {
    execFile('cmd.exe', ['/c', 'start', '', url]);
  } else if (platform === 'darwin') {
    execFile('open', [url]);
  } else {
    execFile('xdg-open', [url]);
  }
});

// Auto-shutdown after 5 minutes of inactivity
let shutdownTimer = setTimeout(shutdown, 5 * 60 * 1000);

server.on('request', function() {
  clearTimeout(shutdownTimer);
  shutdownTimer = setTimeout(shutdown, 5 * 60 * 1000);
});

function shutdown() {
  console.log('Shutting down (idle timeout).');
  server.close();
  process.exit(0);
}

// Handle Ctrl+C gracefully
process.on('SIGINT', function() {
  console.log('\nShutting down.');
  server.close();
  process.exit(0);
});
