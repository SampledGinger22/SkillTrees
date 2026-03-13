export interface MapFrontmatter {
  domain: 'schema' | 'workflow' | 'dependency' | 'purity';
  triggeredBy: string;
  scannerVersion: string;
}

export function buildMapFrontmatter(meta: MapFrontmatter): string {
  const lines: string[] = [];
  lines.push('---');
  lines.push(`refreshed-at: "${new Date().toISOString()}"`);
  lines.push(`triggered-by: "${meta.triggeredBy}"`);
  lines.push(`scanner-version: "${meta.scannerVersion}"`);
  lines.push(`domain: ${meta.domain}`);
  lines.push('---');
  return lines.join('\n');
}
