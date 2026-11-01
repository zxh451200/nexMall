/**
 * H5 产物本地预览：静态文件 + /api 反向代理。
 * Taro 4.3.1 的 `taro build --type h5 --watch` 只重编译、不监听 HTTP 端口，
 * 因此 H5 验收统一用：build:h5 之后运行本脚本。
 *
 * 用法：API_TARGET=http://127.0.0.1:8080 PORT=10086 node scripts/preview-h5.cjs
 */
const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')

const root = path.resolve(__dirname, '..', 'dist')
const port = Number(process.env.PORT || 10086)
const target = new URL(process.env.API_TARGET || 'http://127.0.0.1:8080')

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
}

function serveIndex(res) {
  fs.readFile(path.join(root, 'index.html'), (error, body) => {
    if (error) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
      res.end('请先运行 npm run build:h5')
      return
    }
    res.writeHead(200, { 'Content-Type': TYPES['.html'] })
    res.end(body)
  })
}

http
  .createServer((req, res) => {
    if (!req.url) {
      res.writeHead(400)
      res.end()
      return
    }

    if (req.url.startsWith('/api/')) {
      const proxy = http.request(
        {
          hostname: target.hostname,
          port: target.port,
          path: req.url,
          method: req.method,
          headers: { ...req.headers, host: target.host },
        },
        (upstream) => {
          res.writeHead(upstream.statusCode || 502, upstream.headers)
          upstream.pipe(res)
        },
      )
      proxy.on('error', () => {
        res.writeHead(502, { 'Content-Type': 'text/plain; charset=utf-8' })
        res.end('API 后端不可达')
      })
      req.pipe(proxy)
      return
    }

    const pathname = decodeURIComponent(req.url.split('?')[0])
    const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '')
    const file = path.resolve(root, relative)
    if (!file.startsWith(root + path.sep) && file !== path.join(root, 'index.html')) {
      res.writeHead(403)
      res.end()
      return
    }

    fs.stat(file, (error, stat) => {
      if (error || !stat.isFile()) {
        serveIndex(res)
        return
      }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' })
      fs.createReadStream(file).pipe(res)
    })
  })
  .listen(port, '127.0.0.1', () => {
    console.log(`H5 preview: http://127.0.0.1:${port} (API -> ${target.origin})`)
  })
