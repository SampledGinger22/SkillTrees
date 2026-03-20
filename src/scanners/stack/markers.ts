import type { Confidence } from '../../shared/types.js';

export interface StackMarker {
  file: string;
  weight: number;
  indicates: {
    language: string;
    framework?: string;
    runtime?: string;
    packageManager?: string;
  };
  check?: (content: string) => { framework?: string; confidence?: Confidence } | null;
}

function detectNodeFramework(
  content: string,
): { framework?: string; confidence?: Confidence } | null {
  try {
    const pkg = JSON.parse(content);
    const allDeps = { ...pkg.dependencies, ...pkg.devDependencies };
    if (allDeps['next']) return { framework: 'Next.js', confidence: 'HIGH' };
    if (allDeps['nuxt']) return { framework: 'Nuxt', confidence: 'HIGH' };
    if (allDeps['@sveltejs/kit']) return { framework: 'SvelteKit', confidence: 'HIGH' };
    if (allDeps['@remix-run/node'] || allDeps['@remix-run/react'])
      return { framework: 'Remix', confidence: 'HIGH' };
    if (allDeps['@angular/core']) return { framework: 'Angular', confidence: 'HIGH' };
    if (allDeps['vue']) return { framework: 'Vue', confidence: 'HIGH' };
    if (allDeps['react']) return { framework: 'React', confidence: 'HIGH' };
    if (allDeps['express']) return { framework: 'Express', confidence: 'HIGH' };
    if (allDeps['fastify']) return { framework: 'Fastify', confidence: 'HIGH' };
    if (allDeps['hono']) return { framework: 'Hono', confidence: 'HIGH' };
    if (allDeps['koa']) return { framework: 'Koa', confidence: 'HIGH' };
    return null;
  } catch {
    return null;
  }
}

function detectPythonFramework(
  content: string,
): { framework?: string; confidence?: Confidence } | null {
  if (content.includes('fastapi')) return { framework: 'FastAPI', confidence: 'HIGH' };
  if (content.includes('django')) return { framework: 'Django', confidence: 'HIGH' };
  if (content.includes('flask')) return { framework: 'Flask', confidence: 'HIGH' };
  return null;
}

function detectJavaFramework(
  content: string,
): { framework?: string; confidence?: Confidence } | null {
  if (content.includes('spring-boot')) return { framework: 'Spring Boot', confidence: 'HIGH' };
  if (content.includes('jakarta')) return { framework: 'Jakarta EE', confidence: 'HIGH' };
  return null;
}

export const MARKERS: StackMarker[] = [
  // Node.js / JavaScript / TypeScript
  {
    file: 'package.json',
    weight: 10,
    indicates: { language: 'JavaScript', runtime: 'Node.js', packageManager: 'npm' },
    check: detectNodeFramework,
  },
  {
    file: 'yarn.lock',
    weight: 8,
    indicates: { language: 'JavaScript', runtime: 'Node.js', packageManager: 'yarn' },
  },
  {
    file: 'pnpm-lock.yaml',
    weight: 8,
    indicates: { language: 'JavaScript', runtime: 'Node.js', packageManager: 'pnpm' },
  },
  {
    file: 'bun.lockb',
    weight: 8,
    indicates: { language: 'TypeScript', runtime: 'Bun', packageManager: 'bun' },
  },
  {
    file: 'tsconfig.json',
    weight: 9,
    indicates: { language: 'TypeScript', runtime: 'Node.js' },
  },
  {
    file: 'deno.json',
    weight: 10,
    indicates: { language: 'TypeScript', runtime: 'Deno', packageManager: 'deno' },
  },

  // Python
  {
    file: 'pyproject.toml',
    weight: 10,
    indicates: { language: 'Python', runtime: 'Python' },
    check: (content: string) => {
      if (content.includes('[tool.poetry]')) {
        const fw = detectPythonFramework(content);
        return { ...fw, confidence: 'HIGH' } as { framework?: string; confidence?: Confidence };
      }
      if (content.includes('[tool.hatch]') || content.includes('[tool.setuptools]')) {
        const fw = detectPythonFramework(content);
        return { ...fw, confidence: 'HIGH' } as { framework?: string; confidence?: Confidence };
      }
      return detectPythonFramework(content);
    },
  },
  {
    file: 'requirements.txt',
    weight: 8,
    indicates: { language: 'Python', runtime: 'Python', packageManager: 'pip' },
    check: detectPythonFramework,
  },
  {
    file: 'setup.py',
    weight: 7,
    indicates: { language: 'Python', runtime: 'Python', packageManager: 'setuptools' },
  },
  {
    file: 'Pipfile',
    weight: 9,
    indicates: { language: 'Python', runtime: 'Python', packageManager: 'pipenv' },
  },

  // Rust
  {
    file: 'Cargo.toml',
    weight: 10,
    indicates: { language: 'Rust', runtime: 'Rust', packageManager: 'cargo' },
  },

  // Go
  {
    file: 'go.mod',
    weight: 10,
    indicates: { language: 'Go', runtime: 'Go', packageManager: 'go' },
  },

  // Java
  {
    file: 'pom.xml',
    weight: 10,
    indicates: { language: 'Java', runtime: 'JVM', packageManager: 'Maven' },
    check: detectJavaFramework,
  },
  {
    file: 'build.gradle',
    weight: 10,
    indicates: { language: 'Java', runtime: 'JVM', packageManager: 'Gradle' },
    check: detectJavaFramework,
  },
  {
    file: 'build.gradle.kts',
    weight: 10,
    indicates: { language: 'Kotlin', runtime: 'JVM', packageManager: 'Gradle' },
  },

  // .NET
  {
    file: '*.csproj',
    weight: 10,
    indicates: { language: 'C#', runtime: '.NET', packageManager: 'NuGet' },
  },
  {
    file: '*.sln',
    weight: 8,
    indicates: { language: 'C#', runtime: '.NET', packageManager: 'NuGet' },
  },

  // Ruby
  {
    file: 'Gemfile',
    weight: 10,
    indicates: { language: 'Ruby', runtime: 'Ruby', packageManager: 'bundler' },
  },

  // PHP
  {
    file: 'composer.json',
    weight: 10,
    indicates: { language: 'PHP', runtime: 'PHP', packageManager: 'composer' },
  },

  // Elixir
  {
    file: 'mix.exs',
    weight: 10,
    indicates: { language: 'Elixir', runtime: 'BEAM', packageManager: 'mix' },
  },
];
