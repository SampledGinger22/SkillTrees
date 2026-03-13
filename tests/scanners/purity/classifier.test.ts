import { describe, it, expect, afterEach } from 'vitest';
import { createTempRepo, cleanupTempRepo } from '../../helpers/fixtures.js';
import { PurityScanner } from '../../../src/scanners/purity/classifier.js';
import { createScanContext } from '../../../src/pipeline/context.js';

describe('PurityScanner', () => {
  let repoDir: string;

  afterEach(() => {
    if (repoDir) cleanupTempRepo(repoDir);
  });

  it('classifies modules with fs/http/db imports as effectful', async () => {
    repoDir = createTempRepo({
      'src/fileWriter.ts': `
import { writeFileSync } from 'node:fs';
export function write(data: string) { writeFileSync('/tmp/out', data); }
`,
      'src/apiClient.ts': `
import axios from 'axios';
export async function fetchData() { return axios.get('/api'); }
`,
      'src/dbService.ts': `
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
export async function getUsers() { return prisma.user.findMany(); }
`,
    });

    const scanner = new PurityScanner();
    const ctx = createScanContext(repoDir);
    const result = await scanner.scan(repoDir, ctx);

    const effectfulFiles = result.data.modules
      .filter((m) => m.classification === 'effectful')
      .map((m) => m.file);

    expect(effectfulFiles.length).toBe(3);
    expect(result.data.summary.effectful).toBe(3);
    expect(result.data.summary.pure).toBe(0);
  });

  it('classifies modules with only pure imports as pure', async () => {
    repoDir = createTempRepo({
      'src/utils/math.ts': `
export function add(a: number, b: number): number { return a + b; }
export function multiply(a: number, b: number): number { return a * b; }
`,
      'src/utils/string.ts': `
import { add } from './math';
export function repeat(s: string, n: number): string { return s.repeat(add(n, 0)); }
`,
    });

    const scanner = new PurityScanner();
    const ctx = createScanContext(repoDir);
    const result = await scanner.scan(repoDir, ctx);

    const pureFiles = result.data.modules
      .filter((m) => m.classification === 'pure')
      .map((m) => m.file);

    expect(pureFiles.length).toBe(2);
    expect(result.data.summary.pure).toBe(2);
    expect(result.data.summary.effectful).toBe(0);
  });

  it('categorizes effectful modules by effect type', async () => {
    repoDir = createTempRepo({
      'src/fileWriter.ts': `
import { writeFileSync } from 'node:fs';
export function write(data: string) { writeFileSync('/tmp/out', data); }
`,
      'src/apiClient.ts': `
import axios from 'axios';
export async function fetchData() { return axios.get('/api'); }
`,
      'src/dbService.ts': `
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
export async function getUsers() { return prisma.user.findMany(); }
`,
    });

    const scanner = new PurityScanner();
    const ctx = createScanContext(repoDir);
    const result = await scanner.scan(repoDir, ctx);

    const fileWriter = result.data.modules.find((m) => m.file.includes('fileWriter'));
    expect(fileWriter?.effectCategories).toContain('io');

    const apiClient = result.data.modules.find((m) => m.file.includes('apiClient'));
    expect(apiClient?.effectCategories).toContain('network');

    const dbService = result.data.modules.find((m) => m.file.includes('dbService'));
    expect(dbService?.effectCategories).toContain('database');
  });

  it('detects boundary crossings where pure modules import effectful ones', async () => {
    repoDir = createTempRepo({
      'src/db.ts': `
import { PrismaClient } from '@prisma/client';
export const db = new PrismaClient();
`,
      'src/pure.ts': `
import { db } from './db';
export function getCount() { return db; }
`,
    });

    const scanner = new PurityScanner();
    const ctx = createScanContext(repoDir);
    const result = await scanner.scan(repoDir, ctx);

    expect(result.data.boundaries).toBeDefined();
    expect(result.data.boundaries!.length).toBeGreaterThan(0);
    expect(result.data.boundaries![0].pureModule).toContain('pure');
    expect(result.data.boundaries![0].effectfulImport).toContain('db');
  });

  it('always applies (appliesTo returns true)', async () => {
    repoDir = createTempRepo({ 'file.txt': 'hi' });
    const scanner = new PurityScanner();
    expect(await scanner.appliesTo(repoDir)).toBe(true);
  });
});
