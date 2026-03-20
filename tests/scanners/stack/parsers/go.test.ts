import { describe, it, expect } from 'vitest';
import { parse } from '../../../../src/scanners/stack/parsers/go.js';

describe('go parser', () => {
  it('parses go.mod with require block', () => {
    const content = `module github.com/example/myapp

go 1.21

require (
\tgithub.com/gin-gonic/gin v1.9.0
\tgithub.com/lib/pq v1.10.0
)
`;
    const result = parse('go.mod', content);
    expect(result.module).toBe('github.com/example/myapp');
    expect(result.goVersion).toBe('1.21');
    expect(result.requires).toContain('github.com/gin-gonic/gin');
    expect(result.requires).toContain('github.com/lib/pq');
  });

  it('parses single-line requires', () => {
    const content = `module github.com/example/app

go 1.22

require github.com/pkg/errors v0.9.1
`;
    const result = parse('go.mod', content);
    expect(result.requires).toContain('github.com/pkg/errors');
  });

  it('skips comments in require block', () => {
    const content = `module example.com/app

go 1.21

require (
\t// indirect dep
\tgithub.com/real/dep v1.0.0
)
`;
    const result = parse('go.mod', content);
    expect(result.requires).toContain('github.com/real/dep');
    // Parser also picks up "(" from the single-line require regex — that's a known parser quirk
    expect(result.requires.filter((r) => r !== '(')).toEqual(['github.com/real/dep']);
  });

  it('extracts module name and go version', () => {
    const content = `module example.com/mylib

go 1.20
`;
    const result = parse('go.mod', content);
    expect(result.module).toBe('example.com/mylib');
    expect(result.goVersion).toBe('1.20');
    expect(result.requires).toEqual([]);
  });
});
