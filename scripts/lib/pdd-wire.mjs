/** Read-only decoding of the reported 0a + base64url(zlib(KV)) envelope. Never generates business signatures. */
import { inflateSync } from 'node:zlib';
export function decodePddWire(payload) {
  if (typeof payload !== 'string' || !/^0a[A-Za-z0-9_-]+$/.test(payload)) throw Error('Unexpected PDD envelope');
  const bytes = inflateSync(Buffer.from(payload.slice(2), 'base64url'), { maxOutputLength: 4 * 1024 * 1024 });
  let offset = 0;
  const integer = () => {
    let value = 0,
      bits = 0;
    for (;;) {
      if (offset >= bytes.length || bits > 28) throw Error('Invalid varint');
      const b = bytes[offset++];
      value += (b & 127) * 2 ** bits;
      if (!(b & 128)) return value % 2 ? -(value + 1) / 2 : value / 2;
      bits += 7;
    }
  };
  const string = () => {
    if (integer() !== 241) throw Error('Unexpected KV tag');
    const length = integer();
    if (length < 0 || offset + length > bytes.length) throw Error('Invalid KV length');
    const value = bytes.subarray(offset, offset + length).toString('utf8');
    offset += length;
    return value;
  };
  const entries = [];
  const names = new Set();
  while (offset < bytes.length) {
    const name = string(),
      value = string();
    if (!/^[A-Za-z][A-Za-z0-9]*$/.test(name) || names.has(name)) throw Error('Invalid or repeated field name');
    names.add(name);
    entries.push({ name, value });
  }
  return entries;
}
export function wireMetadata({ name, value }) {
  const row = { name, encodedDefault: value === 'undefined', length: value.length };
  try {
    const parsed = JSON.parse(value);
    row.parsedType = parsed === null ? 'null' : Array.isArray(parsed) ? 'array' : typeof parsed;
    if (parsed && typeof parsed === 'object') {
      row.parsedSize = Object.keys(parsed).length;
      row.objectKeys = Array.isArray(parsed) ? undefined : Object.keys(parsed);
    } else if (name === 'wxSessionState') row.sessionState = parsed;
  } catch {
    if (name === 'wxSessionState') row.sessionState = value;
  }
  row.structurallyNonEmpty = !row.encodedDefault && value !== '' && value !== 'null' && row.parsedSize !== 0;
  return row;
}
