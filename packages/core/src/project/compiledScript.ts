/** Phone builds may replace console; the devtools SDK exposes a non-writable global.
 * A block binding preserves script-level var/route globals and keeps module closures writable. */
export function compiledScriptScope(code: string): string {
  return `{ let console = globalThis.__wxaCompiledConsole || globalThis.console;\ntry {\n${code}\n} finally { globalThis.__wxaCompiledConsole = console; } }`;
}
