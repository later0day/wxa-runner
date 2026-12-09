/** Catalog previews keep every app's frames, native APIs and assets under its own URL. */
export function appBasePath(): string {
  return typeof location === 'undefined'
    ? ''
    : /^(?:\/__apps__\/wx[\da-f]{16}|\/__devices__\/[\da-f-]+\/session\/[\da-f-]+)(?=\/)/.exec(location.pathname)?.[0] || '';
}

export function appUrl(url: string): string {
  const base = appBasePath();
  return base && url.startsWith('/') && !url.startsWith('//') && !url.startsWith(base + '/') ? base + url : url;
}
