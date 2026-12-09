/** Explicit repairs for a known phone build; no basename-based module guessing. */
export interface CompiledAppOptions {
  version?: string;
  dependencies?: Record<string, string[]>;
  initializers?: Record<string, string[]>;
  /** Register factories now, but execute declared page entries on navigation. */
  lazyPageEntries?: string[];
  moduleAliases?: Record<string, string>;
  /** Exact, versioned repairs to verified business source; original files stay unchanged. */
  servicePatches?: {
    file: string;
    sha256: string;
    replacements: { from: string; to: string }[];
  }[];
}
