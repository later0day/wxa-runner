import test from 'node:test';
import assert from 'node:assert/strict';
import { deflateSync } from 'node:zlib';
import { decodePddWire, wireMetadata } from './pdd-wire.mjs';
function int(n) {
  let v = n < 0 ? -2 * n - 1 : 2 * n;
  const r = [];
  do {
    const b = v % 128;
    v = Math.floor(v / 128);
    r.push(b | (v ? 128 : 0));
  } while (v);
  return Buffer.from(r);
}
const string = s => {
  const b = Buffer.from(s);
  return Buffer.concat([int(241), int(b.length), b]);
};
const envelope = b => '0a' + deflateSync(b).toString('base64url');
const pairs = rows => envelope(Buffer.concat(rows.flatMap(([k, v]) => [string(k), string(v)])));
test('decode original KV envelope including UTF-8 and empty objects', () => {
  assert.deepEqual(
    decodePddWire(
      pairs([
        ['sys', '{"model":"测试"}'],
        ['location', '{}']
      ])
    ),
    [
      { name: 'sys', value: '{"model":"测试"}' },
      { name: 'location', value: '{}' }
    ]
  );
});
test('reject wrong tag, truncated string, malformed varint and repeated names', () => {
  for (const b of [
    Buffer.concat([int(242), int(1), Buffer.from('a')]),
    Buffer.concat([int(241), int(100), Buffer.from('a')]),
    Buffer.from([128, 128, 128, 128, 128, 128])
  ])
    assert.throws(() => decodePddWire(envelope(b)));
  assert.throws(
    () =>
      decodePddWire(
        pairs([
          ['sys', 'a'],
          ['sys', 'b']
        ])
      ),
    /repeated/
  );
});
test('reject non-envelope, invalid field names and oversized inflation', () => {
  assert.throws(() => decodePddWire('other'));
  assert.throws(() => decodePddWire(pairs([['bad.name', 'x']])));
  assert.throws(() => decodePddWire(envelope(Buffer.alloc(4 * 1024 * 1024 + 1))));
});
test('metadata distinguishes empty/default/expired from zero and false', () => {
  for (const value of ['{}', '[]', 'undefined', 'null', ''])
    assert.equal(wireMetadata({ name: 'location', value }).structurallyNonEmpty, false);
  for (const value of ['0', 'false']) assert.equal(wireMetadata({ name: 'brightness', value }).structurallyNonEmpty, true);
  assert.equal(wireMetadata({ name: 'wxSessionState', value: 'expired' }).sessionState, 'expired');
});
