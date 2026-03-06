import { parse as parseToml } from 'smol-toml';

export interface RustParsed {
  dependencies: string[];
  edition: string | null;
  features: string[];
}

export function parse(_filePath: string, content: string): RustParsed {
  const parsed = parseToml(content) as Record<string, unknown>;
  const pkg = parsed['package'] as Record<string, unknown> | undefined;
  const deps = parsed['dependencies'] as Record<string, unknown> | undefined;

  return {
    dependencies: deps ? Object.keys(deps) : [],
    edition: (pkg?.['edition'] as string) ?? null,
    features: Object.keys((parsed['features'] as Record<string, unknown>) ?? {}),
  };
}
