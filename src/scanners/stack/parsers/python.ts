import { parse as parseToml } from 'smol-toml';

export interface PythonParsed {
  dependencies: string[];
  tool: string | null;
  framework: string | null;
}

export function parse(_filePath: string, content: string): PythonParsed {
  const fileName = _filePath.split('/').pop() ?? '';

  if (fileName === 'requirements.txt') {
    const deps = content
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith('#'))
      .map((l) => l.split(/[=<>!~]/)[0].trim());
    return { dependencies: deps, tool: 'pip', framework: null };
  }

  // pyproject.toml
  const parsed = parseToml(content) as Record<string, unknown>;
  const tool = parsed['tool'] as Record<string, unknown> | undefined;
  let toolName: string | null = null;
  if (tool?.['poetry']) toolName = 'Poetry';
  else if (tool?.['hatch']) toolName = 'Hatch';
  else if (tool?.['setuptools']) toolName = 'setuptools';

  const deps: string[] = [];
  if (tool?.['poetry']) {
    const poetryDeps = (tool['poetry'] as Record<string, unknown>)['dependencies'] as
      | Record<string, unknown>
      | undefined;
    if (poetryDeps) {
      deps.push(...Object.keys(poetryDeps).filter((k) => k !== 'python'));
    }
  }

  return { dependencies: deps, tool: toolName, framework: null };
}
