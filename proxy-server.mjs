import http from 'node:http';
import { URL } from 'node:url';

// 仅用于本机安全研究，关闭 TLS 证书校验，避免部分站点证书链问题。
// 千万不要在生产环境或对外提供的服务中这样配置。
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

const PORT = process.env.PROXY_PORT ? Number(process.env.PROXY_PORT) : 8787;
// 监听所有网卡，便于同网段其他人使用；仅本机使用时可用 HOST=127.0.0.1
const HOST = process.env.PROXY_HOST ?? '0.0.0.0';

function sendCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

const server = http.createServer(async (req, res) => {
  sendCorsHeaders(res);

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const requestUrl = new URL(req.url ?? '/', `http://${req.headers.host}`);

  if (requestUrl.pathname !== '/proxy') {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
    return;
  }

  const target = requestUrl.searchParams.get('url');
  if (!target) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Missing url parameter');
    return;
  }

  let targetUrl;
  try {
    targetUrl = new URL(target);
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Invalid url parameter');
    return;
  }

  if (targetUrl.protocol !== 'http:' && targetUrl.protocol !== 'https:') {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Only http/https are allowed');
    return;
  }

  try {
    const upstream = await fetch(targetUrl, {
      method: 'GET',
      headers: {
        'User-Agent': 'fingerprint-generator-proxy/1.0',
      },
    });

    const text = await upstream.text();

    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(text);
  } catch (error) {
    console.error('Proxy error:', error);
    res.writeHead(502, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Failed to fetch target URL');
  }
});

server.listen(PORT, HOST, () => {
  // eslint-disable-next-line no-console
  console.log(`Proxy server listening on http://${HOST}:${PORT} (others can use http://<本机IP>:${PORT})`);
});

