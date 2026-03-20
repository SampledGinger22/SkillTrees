import { describe, it, expect } from 'vitest';
import { parse } from '../../../../src/scanners/stack/parsers/python.js';

describe('python parser', () => {
  describe('requirements.txt', () => {
    it('extracts dependencies from requirements.txt', () => {
      const content = 'flask>=2.0\nrequests==2.28.0\n# comment\nnumpy~=1.24';
      const result = parse('requirements.txt', content);
      expect(result.dependencies).toEqual(['flask', 'requests', 'numpy']);
      expect(result.tool).toBe('pip');
    });

    it('skips comments and blank lines', () => {
      const content = '# This is a comment\n\nflask\n  \n# another comment';
      const result = parse('requirements.txt', content);
      expect(result.dependencies).toEqual(['flask']);
    });
  });

  describe('pyproject.toml', () => {
    it('detects Poetry and extracts dependencies', () => {
      const content = `[tool.poetry]
name = "myapp"

[tool.poetry.dependencies]
python = "^3.11"
flask = "^2.0"
requests = "^2.28"
`;
      const result = parse('pyproject.toml', content);
      expect(result.tool).toBe('Poetry');
      expect(result.dependencies).toContain('flask');
      expect(result.dependencies).toContain('requests');
      expect(result.dependencies).not.toContain('python');
    });

    it('detects Hatch', () => {
      const content = `[tool.hatch]
version = "0.1.0"
`;
      const result = parse('pyproject.toml', content);
      expect(result.tool).toBe('Hatch');
    });

    it('detects setuptools', () => {
      const content = `[tool.setuptools]
packages = ["myapp"]
`;
      const result = parse('pyproject.toml', content);
      expect(result.tool).toBe('setuptools');
    });
  });
});
