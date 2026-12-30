// 手元で遊ぶためのサーバー。このPCの中からしか開けない。 node tools/serve.js → http://127.0.0.1:5190/
const http = require('http'), fs = require('fs'), path = require('path'), ROOT = path.resolve(__dirname, '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
http.createServer((q, r) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT + path.sep) || !T[path.extname(p)] || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': T[path.extname(p)] + '; charset=utf-8', 'Cache-Control': 'no-store' }); fs.createReadStream(p).pipe(r);
}).listen(5190, '127.0.0.1');
