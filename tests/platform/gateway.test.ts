import { spawn } from 'node:child_process';
import net from 'node:net';
import { once } from 'node:events';
import { it, expect } from 'vitest';
import { REPO_ROOT } from '../helpers';

it('redirects plaintext only to the canonical HTTPS manager and never downgrades failed TLS', async () => {
  let hits = 0;
  const upstream = net.createServer(socket =>
    socket.on('data', bytes => {
      hits++;
      socket.end(Buffer.concat([Buffer.from('TLS:'), bytes]));
    })
  );
  upstream.listen(0, '127.0.0.1');
  await once(upstream, 'listening');
  const child = spawn(process.execPath, ['scripts/platform-gateway.mjs'], {
    cwd: REPO_ROOT,
    env: {
      ...process.env,
      WXA_GATEWAY_PORT: '0',
      WXA_TLS_PORT: String((upstream.address() as net.AddressInfo).port),
      WXA_PUBLIC_ORIGIN: 'https://manager.example.com:3000'
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  try {
    const [line] = await once(child.stdout!, 'data');
    const port = JSON.parse(String(line)).port;
    const response = await fetch('http://127.0.0.1:' + port + '/?device=one', { redirect: 'manual' });
    expect(response.status).toBe(308);
    expect(response.headers.get('location')).toBe('https://manager.example.com:3000/?device=one');
    expect(hits).toBe(0);
    const bytes = Buffer.from([22, 3, 3, 0, 1, 42]);
    const send = () =>
      new Promise<Buffer>((resolve, reject) => {
        const socket = net.connect(port, '127.0.0.1', () => socket.write(bytes));
        const chunks: Buffer[] = [];
        socket.on('data', b => chunks.push(b));
        socket.on('end', () => resolve(Buffer.concat(chunks)));
        socket.on('error', reject);
      });
    expect(await send()).toEqual(Buffer.concat([Buffer.from('TLS:'), bytes]));
    expect(hits).toBe(1);
    await new Promise<void>(resolve => upstream.close(() => resolve()));
    expect(await send()).toHaveLength(0);
    expect(hits).toBe(1);
  } finally {
    child.kill('SIGTERM');
    await once(child, 'exit');
    if (upstream.listening) await new Promise<void>(resolve => upstream.close(() => resolve()));
  }
});
