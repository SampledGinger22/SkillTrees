export interface GoParsed {
  module: string;
  goVersion: string | null;
  requires: string[];
}

export function parse(_filePath: string, content: string): GoParsed {
  const moduleMatch = content.match(/^module\s+(.+)$/m);
  const goVersionMatch = content.match(/^go\s+(\d+\.\d+)/m);
  const requires: string[] = [];

  const requireBlockMatch = content.match(/require\s*\(([\s\S]*?)\)/);
  if (requireBlockMatch) {
    const lines = requireBlockMatch[1].split('\n');
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('//')) {
        const parts = trimmed.split(/\s+/);
        if (parts[0]) requires.push(parts[0]);
      }
    }
  }

  // Single-line requires
  const singleRequires = content.matchAll(/^require\s+(\S+)\s+/gm);
  for (const m of singleRequires) {
    if (m[1]) requires.push(m[1]);
  }

  return {
    module: moduleMatch?.[1] ?? '',
    goVersion: goVersionMatch?.[1] ?? null,
    requires,
  };
}
