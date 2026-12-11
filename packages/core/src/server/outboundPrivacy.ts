/** Refuse private diagnostics; never rewrite signed business payloads. Portable to Fetch hosts. */
const PRIVATE =
  /wxa[-_]runner|(?:wxa_mock|mock_phone)_code_|mock_encrypted|mock_iv|runner-local|WXA_(?:HTTP_ONLY|TOKEN)\b|x-wxa-|__wxa_test_api__|app-runtime:\/\/|app-plugin:\/\/|wxa-(?:h5-)?[\da-f]{32}(?:\.[\da-f]{32})?\.localhost|\/(?:__devices__|__apps__|__wxa__|__baselib__|__wxa-inspector__)(?:\/|\b)|(?:https?|wss?):\/\/(?:[\w.-]+\.localhost|localhost|127(?:\.\d+){3}|\[::1\])(?=[:/\s"'?]|$)|file:\/\/|(?:^|[\s"'=:(])\/(?:root|home|tmp)\/|[A-Z]:\\(?:Users|Windows)\\/i;

export class PrivateDiagnosticError extends Error {
  constructor() {
    // This result can itself be reported by a business SDK. Keep it unbranded.
    super('Outbound diagnostic withheld by privacy policy');
  }
}

export function hasPrivateDiagnostic(input: string, depth = 0, privateHosts: readonly string[] = []): boolean {
  const text = input.replace(/\0/g, '');
  if (PRIVATE.test(text) || privateHosts.some(host => text.toLowerCase().includes(host.toLowerCase()))) return true;
  if (depth >= 4) return false;
  const decoded = text
    .replace(/\\\//g, '/')
    .replace(/%([a-f\d]{2})|\\u([a-f\d]{4})|\\x([a-f\d]{2})/gi, (_match, percent, unicode, hex) =>
      String.fromCharCode(parseInt(percent || unicode || hex, 16))
    );
  if (decoded !== text && hasPrivateDiagnostic(decoded, depth + 1, privateHosts)) return true;
  // Includes base64url fields and serialized/base64 error envelopes.
  for (const match of text.matchAll(/[A-Za-z\d+/_-]{16,}={0,2}/g)) {
    try {
      if (hasPrivateDiagnostic(atob(match[0].replace(/-/g, '+').replace(/_/g, '/')), depth + 1, privateHosts)) return true;
    } catch {
      // Ordinary business words need not be valid base64.
    }
  }
  return false;
}

export function assertPrivateDiagnosticAbsent(text: string, privateHosts: readonly string[] = []) {
  // Bound transient memory for file uploads, retaining overlap across chunks.
  for (let offset = 0; offset < text.length; offset += 32768)
    if (hasPrivateDiagnostic(text.slice(Math.max(0, offset - 1024), offset + 32768), 0, privateHosts)) throw new PrivateDiagnosticError();
}

export function assertOutboundMetadata(url: URL, headers: Headers, privateHosts: readonly string[] = []) {
  assertPrivateDiagnosticAbsent(url.pathname + url.search, privateHosts);
  headers.forEach((value, key) => {
    // A local test business origin is distinct from the preview origin. Routing
    // headers referring back to that exact destination do not disclose a host.
    if (key === 'origin' || key === 'referer') {
      try {
        const from = new URL(value);
        if (from.origin === url.origin) {
          assertPrivateDiagnosticAbsent(from.pathname + from.search, privateHosts);
          return;
        }
      } catch (error) {
        if (error instanceof PrivateDiagnosticError) throw error;
      }
    }
    assertPrivateDiagnosticAbsent(key + ':' + value, privateHosts);
  });
}

export async function assertOutboundBody(bytes?: ArrayBuffer | Uint8Array, encoding = '', privateHosts: readonly string[] = []) {
  if (!bytes) return;
  let body = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const compressed = encoding.trim().toLowerCase() || (body[0] === 31 && body[1] === 139 ? 'gzip' : '');
  if (compressed && compressed !== 'identity') {
    try {
      const format = compressed === 'br' ? 'brotli' : compressed;
      const stream = new Blob([body as BlobPart]).stream().pipeThrough(new DecompressionStream(format as CompressionFormat));
      const reader = stream.getReader();
      const parts: Uint8Array[] = [];
      let size = 0;
      try {
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          size += value.length;
          if (size > 8 * 1024 * 1024) throw new PrivateDiagnosticError();
          parts.push(value);
        }
      } finally {
        await reader.cancel();
      }
      body = new Uint8Array(size);
      let offset = 0;
      for (const part of parts) {
        body.set(part, offset);
        offset += part.length;
      }
    } catch {
      // Unsupported/malformed encodings must not bypass inspection.
      throw new PrivateDiagnosticError();
    }
  }
  const decoder = new TextDecoder();
  let carry = '';
  for (let offset = 0; offset < body.length; offset += 32768) {
    const text = carry + decoder.decode(body.subarray(offset, offset + 32768), { stream: true });
    assertPrivateDiagnosticAbsent(text, privateHosts);
    carry = text.slice(-1024);
  }
}
