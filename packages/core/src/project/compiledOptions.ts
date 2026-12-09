/** Explicit repairs for a known phone build; no basename-based module guessing. */
export interface CompiledAppOptions {
  version?: string;
  dependencies?: Record<string, string[]>;
  initializers?: Record<string, string[]>;
  moduleAliases?: Record<string, string>;
}
