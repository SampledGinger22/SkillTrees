import { describe, it, expect, afterEach } from 'vitest';
import { StackScanner } from '../../../src/scanners/stack/detector.js';
import { createScanContext } from '../../../src/pipeline/context.js';
import { createTempRepo, cleanupTempRepo } from '../../helpers/fixtures.js';

describe('StackScanner', { timeout: 15000 }, () => {
  const scanner = new StackScanner();
  let tempDir: string;

  afterEach(() => {
    if (tempDir) {
      cleanupTempRepo(tempDir);
    }
  });

  it('implements Scanner interface with category "stack"', () => {
    expect(scanner.name).toBe('stack-detector');
    expect(scanner.category).toBe('stack');
  });

  it('appliesTo returns true for any repo', async () => {
    expect(await scanner.appliesTo('/tmp/anything')).toBe(true);
  });

  it('detects Node.js + Next.js from package.json with "next" dependency', async () => {
    tempDir = createTempRepo({
      'package.json': JSON.stringify({
        dependencies: { next: '^14.0.0', react: '^18.0.0' },
        devDependencies: { typescript: '^5.0.0' },
      }),
    });
    const ctx = createScanContext(tempDir);
    const result = await scanner.scan(tempDir, ctx);
    expect(result.data.language).toMatch(/typescript|javascript/i);
    expect(result.data.framework).toBe('Next.js');
    expect(result.data.runtime).toBe('Node.js');
    expect(result.confidence).toBe('HIGH');
  });

  it('detects Rust + cargo from Cargo.toml', async () => {
    tempDir = createTempRepo({
      'Cargo.toml':
        '[package]\nname = "myapp"\nversion = "0.1.0"\nedition = "2021"\n\n[dependencies]\nserde = "1.0"\n',
    });
    const ctx = createScanContext(tempDir);
    const result = await scanner.scan(tempDir, ctx);
    expect(result.data.language).toBe('Rust');
    expect(result.data.packageManager).toBe('cargo');
    expect(result.confidence).toBe('HIGH');
  });

  it('detects Go from go.mod', async () => {
    tempDir = createTempRepo({
      'go.mod':
        'module github.com/user/myapp\n\ngo 1.22\n\nrequire (\n\tgithub.com/gin-gonic/gin v1.9.1\n)\n',
    });
    const ctx = createScanContext(tempDir);
    const result = await scanner.scan(tempDir, ctx);
    expect(result.data.language).toBe('Go');
    expect(result.confidence).toBe('HIGH');
  });

  it('detects Python + Poetry from pyproject.toml', async () => {
    tempDir = createTempRepo({
      'pyproject.toml':
        '[tool.poetry]\nname = "myapp"\nversion = "0.1.0"\n\n[tool.poetry.dependencies]\npython = "^3.11"\nfastapi = "^0.100"\n',
    });
    const ctx = createScanContext(tempDir);
    const result = await scanner.scan(tempDir, ctx);
    expect(result.data.language).toBe('Python');
    expect(result.data.packageManager).toBe('Poetry');
    expect(result.confidence).toBe('HIGH');
  });

  it('detects Java + Maven from pom.xml', async () => {
    tempDir = createTempRepo({
      'pom.xml':
        '<project><groupId>com.example</groupId><artifactId>myapp</artifactId><dependencies><dependency><groupId>org.springframework.boot</groupId><artifactId>spring-boot-starter</artifactId></dependency></dependencies></project>',
    });
    const ctx = createScanContext(tempDir);
    const result = await scanner.scan(tempDir, ctx);
    expect(result.data.language).toBe('Java');
    expect(result.data.packageManager).toBe('Maven');
    expect(result.confidence).toBe('HIGH');
  });

  it('detects C#/.NET from .csproj', async () => {
    tempDir = createTempRepo({
      'MyApp.csproj':
        '<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup><TargetFramework>net8.0</TargetFramework></PropertyGroup><ItemGroup><PackageReference Include="Newtonsoft.Json" Version="13.0.1" /></ItemGroup></Project>',
    });
    const ctx = createScanContext(tempDir);
    const result = await scanner.scan(tempDir, ctx);
    expect(result.data.language).toBe('C#');
    expect(result.data.runtime).toBe('.NET');
    expect(result.confidence).toBe('HIGH');
  });

  it('detects build/test/lint commands from package.json scripts', async () => {
    tempDir = createTempRepo({
      'package.json': JSON.stringify({
        dependencies: { express: '^4.0.0' },
        scripts: {
          test: 'vitest run',
          lint: 'eslint .',
          build: 'tsc',
          dev: 'tsx watch src/index.ts',
        },
      }),
    });
    const ctx = createScanContext(tempDir);
    const result = await scanner.scan(tempDir, ctx);
    expect(result.data.testCommand).toBe('vitest run');
    expect(result.data.lintCommand).toBe('eslint .');
    expect(result.data.buildCommand).toBe('tsc');
    expect(result.data.devCommand).toBe('tsx watch src/index.ts');
  });

  it('detects commands from Makefile targets', async () => {
    tempDir = createTempRepo({
      'go.mod': 'module github.com/user/myapp\n\ngo 1.22\n',
      Makefile:
        '.PHONY: test lint build\n\ntest:\n\tgo test ./...\n\nlint:\n\tgolangci-lint run\n\nbuild:\n\tgo build -o bin/app ./cmd/app\n',
    });
    const ctx = createScanContext(tempDir);
    const result = await scanner.scan(tempDir, ctx);
    expect(result.data.testCommand).toBeDefined();
    expect(result.data.lintCommand).toBeDefined();
    expect(result.data.buildCommand).toBeDefined();
  });

  it('handles polyglot repo with weighted results', async () => {
    tempDir = createTempRepo({
      'package.json': JSON.stringify({
        dependencies: { express: '^4.0.0' },
        scripts: { test: 'jest' },
      }),
      'services/api/go.mod': 'module github.com/user/api\n\ngo 1.22\n',
    });
    const ctx = createScanContext(tempDir);
    const result = await scanner.scan(tempDir, ctx);
    // Root-level package.json should be primary
    expect(result.data.allDetections.length).toBeGreaterThanOrEqual(2);
    // Primary detection is the higher-weighted one
    expect(result.data.allDetections[0].weight).toBeGreaterThanOrEqual(
      result.data.allDetections[1].weight,
    );
  });

  it('returns MEDIUM confidence "unknown" for empty repo', async () => {
    tempDir = createTempRepo({});
    const ctx = createScanContext(tempDir);
    const result = await scanner.scan(tempDir, ctx);
    expect(result.data.language).toBe('unknown');
    expect(result.confidence).toBe('MEDIUM');
    expect(result.warnings.length).toBeGreaterThan(0);
  });
});
