// Loopback only. Never expose version history, drafts, or tooling.
import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
const dir = fileURLToPath(new URL('./', import.meta.url))
const port = Number(process.argv[2] || 4848)
const types = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.html': 'text/html',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.tif': 'image/tiff',
  '.txt': 'text/plain',
  '.xml': 'application/xml',
}
createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost')
    const path = decodeURIComponent(url.pathname)
    if (!/^\/[a-z0-9_/-]*(\.[a-z0-9]+)?$/i.test(path) || path.includes('/.') || path.includes('//'))
      throw Error()
    let file = resolve(dir, '.' + path)
    if (!file.startsWith(dir) && file + sep !== dir) throw Error()
    if ((await stat(file)).isDirectory()) {
      if (!path.endsWith('/')) {
        res.writeHead(301, { Location: path + '/' + url.search })
        return res.end()
      }
      file = resolve(file, 'index.html')
    }
    const mime = types[extname(file)]
    if (!mime || path === '/package.json') throw Error()
    const body = await readFile(file)
    res.writeHead(200, {
      'content-type': mime + (mime.startsWith('text/') ? '; charset=utf-8' : ''),
      'cache-control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    })
    res.end(body)
  } catch {
    res.writeHead(404, { 'content-type': 'text/html;charset=utf-8' })
    res.end(await readFile(resolve(dir, '404.html')).catch(() => 'Page not found'))
  }
}).listen(port, '127.0.0.1', () => console.log('Preview http://127.0.0.1:' + port + '/'))
