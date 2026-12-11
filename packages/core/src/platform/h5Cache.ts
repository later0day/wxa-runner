/** Only upstream-fresh static resources may enter this lease's private browser cache. */
export function h5CacheControl(method: string, destination: string, response: Response, request: Headers) {
  if (
    method !== 'GET' ||
    response.status !== 200 ||
    !['script', 'style', 'image', 'font'].includes(destination) ||
    request.has('authorization') ||
    request.has('range') ||
    response.headers.has('set-cookie')
  )
    return 'no-store';
  const setCookies = response.headers.get('x-wxa-set-cookie');
  if (setCookies && setCookies !== encodeURIComponent('[]')) return 'no-store';
  const policy = response.headers.get('cache-control') || '';
  if (/(?:^|,)\s*(?:private|no-store|no-cache)\b/i.test(policy)) return 'no-store';
  const vary = (response.headers.get('vary') || '')
    .toLowerCase()
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
  // The relay fixes request encoding itself. Other variants may depend on
  // account or fingerprint information unavailable to the browser cache.
  if (vary.some(name => name !== 'accept-encoding')) return 'no-store';
  const lifetime = Number(/(?:^|,)\s*max-age\s*=\s*"?(\d+)"?(?:\s*,|\s*$)/i.exec(policy)?.[1] || 0);
  const age = Number(response.headers.get('age') || 0);
  if (!Number.isFinite(age) || age < 0) return 'no-store';
  const date = Date.parse(response.headers.get('date') || '');
  const apparentAge = Number.isFinite(date) ? Math.max(0, Math.floor((Date.now() - date) / 1000)) : 0;
  const remaining = Math.min(86400, lifetime - Math.max(age, apparentAge));
  return remaining > 0 ? 'private, max-age=' + Math.floor(remaining) : 'no-store';
}
