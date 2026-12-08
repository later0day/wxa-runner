/** Download official, signed WeChat base libraries without a DevTools installation. */
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createHash, createVerify } from 'node:crypto';

// Public key shipped in WeChat DevTools 2.02.2609250, js/92871d7da8faa6699047cf98ecc1602b.js.
const PUBLIC_KEY = `-----BEGIN PUBLIC KEY-----
MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQCZm2cFP/uF81V5KH/B9dn/g7WA
CM3yu0P7n9sm/O6c58HTYI0+xugCfwMuoX7hyU4jkWbZ/BYK7IgWhmVfiRtgomJe
wuZlxfGUpmrr1PA2KbYVpPW0V6e/2uZu1Ev3xU7PkHKYf4AKgPO8w98hvKlUJRbk
H4AYMxX6eL9j9qCBGQIDAQAB
-----END PUBLIC KEY-----`;
const API = 'https://servicewechat.com/wxa-dev-logic/getpublibdownloadurl';
const DEFAULT_VERSIONS = ['2.32.3', '3.3.4', '3.5.8', '3.7.0', '3.7.1', '3.8.8', '3.18.2'];

async function response(url) {
  const result = await fetch(url, { signal: AbortSignal.timeout(120_000) });
  if (!result.ok) throw new Error(`${url}: HTTP ${result.status}`);
  return result;
}

function verify(data, signature) {
  const md5 = createHash('md5').update(data).digest('hex');
  return createVerify('RSA-SHA1').update(md5).verify(PUBLIC_KEY, signature, 'base64');
}

const versions = process.argv.slice(2).length ? process.argv.slice(2) : DEFAULT_VERSIONS;
if (versions.some(version => !/^\d+\.\d+\.\d+$/.test(version))) throw new Error('参数必须是基础库版本号，例如 3.18.2');
const dir = process.env.WXA_VENDOR_DIR || path.join(os.homedir(), '.wxa-runner', 'WeappVendor');
await fs.mkdir(dir, { recursive: true });
const query = new URLSearchParams({ publibversion: versions.join(';') });
const metadata = await (await response(`${API}?${query}`)).json();
if (metadata.baseresponse?.errcode) throw new Error(JSON.stringify(metadata.baseresponse));
for (const version of versions) {
  const info = metadata.version_list?.find(item => item.version === version);
  if (!info?.url || !info.md5) throw new Error(`官方接口没有返回 ${version} 的下载地址和签名`);
  const url = new URL(info.url);
  if (url.protocol !== 'https:' || url.hostname !== 'res.servicewechat.com') throw new Error(`非官方 HTTPS 地址：${url}`);
  const file = path.join(dir, `${version}.wxvpkg`);
  let data = await fs.readFile(file).catch(() => null);
  if (!data || !verify(data, info.md5)) {
    data = Buffer.from(await (await response(url)).arrayBuffer());
    if (!verify(data, info.md5)) throw new Error(`${version} 官方签名校验失败`);
    const tmp = `${file}.${process.pid}.tmp`;
    await fs.writeFile(tmp, data);
    await fs.rename(tmp, file);
  }
  await fs.writeFile(
    `${file}.json`,
    JSON.stringify(
      {
        ...info,
        downloadedFrom: url.href,
        sha256: createHash('sha256').update(data).digest('hex'),
        signatureVerified: true
      },
      null,
      2
    ) + '\n'
  );
  console.log(`${version}: 官方签名验证通过，${data.length} bytes → ${file}`);
}
