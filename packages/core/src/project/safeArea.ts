/** Desktop CSS env() has no phone insets. Keep fallbacks intact, including wcsc array fragments. */
export function rewriteSafeAreaInsets(code: string): string {
  return code.replace(/\b(?:env|constant)\(\s*safe-area-inset-(top|right|bottom|left)\b/g, 'var(--wxa-safe-area-inset-$1');
}
