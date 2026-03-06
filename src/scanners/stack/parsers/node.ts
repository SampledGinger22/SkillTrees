export interface NodeParsed {
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
  scripts: Record<string, string>;
  engines: Record<string, string>;
  type?: string;
  bin?: Record<string, string> | string;
  workspaces?: string[];
}

export function parse(_filePath: string, content: string): NodeParsed {
  const pkg = JSON.parse(content);
  return {
    dependencies: pkg.dependencies ?? {},
    devDependencies: pkg.devDependencies ?? {},
    scripts: pkg.scripts ?? {},
    engines: pkg.engines ?? {},
    type: pkg.type,
    bin: pkg.bin,
    workspaces: pkg.workspaces,
  };
}
