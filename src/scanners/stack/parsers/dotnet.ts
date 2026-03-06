export interface DotnetParsed {
  targetFramework: string | null;
  packageReferences: Array<{ name: string; version: string }>;
}

export function parse(_filePath: string, content: string): DotnetParsed {
  const tfMatch = content.match(/<TargetFramework>([^<]+)<\/TargetFramework>/);
  const pkgMatches = content.matchAll(/<PackageReference\s+Include="([^"]+)"\s+Version="([^"]+)"/g);

  const packageReferences: Array<{ name: string; version: string }> = [];
  for (const m of pkgMatches) {
    if (m[1] && m[2]) {
      packageReferences.push({ name: m[1], version: m[2] });
    }
  }

  return {
    targetFramework: tfMatch?.[1] ?? null,
    packageReferences,
  };
}
