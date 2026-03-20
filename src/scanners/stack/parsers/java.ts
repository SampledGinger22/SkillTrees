export interface JavaParsed {
  groupId: string | null;
  artifactId: string | null;
  dependencies: string[];
  hasSpringBoot: boolean;
  hasJakarta: boolean;
}

export function parse(_filePath: string, content: string): JavaParsed {
  const groupMatch = content.match(/<groupId>([^<]+)<\/groupId>/);
  const artifactMatch = content.match(/<artifactId>([^<]+)<\/artifactId>/);

  const depMatches = content.matchAll(
    /<dependency>[\s\S]*?<artifactId>([^<]+)<\/artifactId>[\s\S]*?<\/dependency>/g,
  );
  const dependencies: string[] = [];
  for (const m of depMatches) {
    if (m[1]) dependencies.push(m[1]);
  }

  return {
    groupId: groupMatch?.[1] ?? null,
    artifactId: artifactMatch?.[1] ?? null,
    dependencies,
    hasSpringBoot: content.includes('spring-boot'),
    hasJakarta: content.includes('jakarta'),
  };
}
