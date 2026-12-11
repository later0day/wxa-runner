// One public port: TLS bytes go to Caddy; plaintext only redirects to the configured HTTPS origin.
import net from 'node:net';
import http from 'node:http';
const origin = new URL(process.env.WXA_PUBLIC_ORIGIN || 'https://manager.47-242-209-41.sslip.io:3000');
if (origin.protocol !== 'https:' || origin.username || origin.password) throw Error('HTTPS public origin required');
const redirect = http.createServer((req, res) => {
  let target = '/';
  try {
    const value = new URL(req.url || '/', origin);
    target = value.pathname + value.search;
  } catch {}
  res.writeHead(308, { Location: origin.origin + target, 'Cache-Control': 'no-store', Connection: 'close' });
  res.end();
});
const connections = new Set();
const server = net.createServer(client => {
  connections.add(client);
  client.once('close', () => connections.delete(client));
  client.on('error', () => client.destroy());
  client.setTimeout(10000, () => client.destroy());
  client.once('data', first => {
    client.pause();
    client.setTimeout(0);
    client.unshift(first);
    if (first[0] !== 22) {
      redirect.emit('connection', client);
      client.resume();
      return;
    }
    const upstream = net.connect({ host: '127.0.0.1', port: Number(process.env.WXA_TLS_PORT || 8443) });
    upstream.on('connect', () => {
      client.pipe(upstream).pipe(client);
      client.resume();
    });
    upstream.on('error', () => client.destroy());
    upstream.once('close', () => client.destroy());
    client.once('close', () => upstream.destroy());
  });
});
server.listen(Number(process.env.WXA_GATEWAY_PORT || 3000), '0.0.0.0', () => {
  console.log(JSON.stringify({ port: server.address().port }));
});
for (const signal of ['SIGTERM', 'SIGINT'])
  process.on(signal, () => {
    server.close(() => process.exit(0));
    for (const socket of connections) socket.destroy();
  });
