import { describe, it, expect } from 'vitest';
import { annotateDirectory, type DirectoryAnnotation } from '../../../src/scanners/structure/annotator.js';

describe('annotateDirectory', () => {
  it('labels src/components as UI components', () => {
    const result = annotateDirectory('components', [
      'Button.tsx',
      'Header.tsx',
      'Footer.tsx',
    ], 'src');
    expect(result.purpose).toBe('UI components');
    expect(result.confidence).toBe('HIGH');
  });

  it('labels src/api as API routes', () => {
    const result = annotateDirectory('api', [
      'users.ts',
      'posts.ts',
    ], 'src');
    expect(result.purpose).toBe('API routes/endpoints');
    expect(result.confidence).toBe('HIGH');
  });

  it('labels tests/ as Test files', () => {
    const result = annotateDirectory('tests', [
      'auth.test.ts',
      'user.test.ts',
    ], '');
    expect(result.purpose).toBe('Test files');
    expect(result.confidence).toBe('HIGH');
  });

  it('labels prisma/ as Database schema (ORM)', () => {
    const result = annotateDirectory('prisma', [
      'schema.prisma',
    ], '');
    expect(result.purpose).toBe('Database schema (ORM)');
    expect(result.confidence).toBe('HIGH');
  });

  it('labels migrations/ as Database migrations', () => {
    const result = annotateDirectory('migrations', [
      '001_create_users.sql',
      '002_add_posts.sql',
    ], '');
    expect(result.purpose).toBe('Database migrations');
    expect(result.confidence).toBe('HIGH');
  });

  it('infers Test files from file extensions even for non-standard dir name', () => {
    const result = annotateDirectory('checks', [
      'auth.test.ts',
      'user.test.ts',
      'index.test.ts',
    ], 'src');
    expect(result.purpose).toBe('Test files');
    expect(result.confidence).toBe('MEDIUM');
  });

  it('labels unknown directories with LOW confidence', () => {
    const result = annotateDirectory('foobar', [
      'something.txt',
      'another.dat',
    ], '');
    expect(result.purpose).toBe('Unknown purpose');
    expect(result.confidence).toBe('LOW');
  });
});
