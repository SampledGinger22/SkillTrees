import { describe, it, expect, afterEach } from 'vitest';
import { createTempRepo, cleanupTempRepo } from '../../helpers/fixtures.js';
import { SchemaScanner } from '../../../src/scanners/schema/detector.js';
import { createScanContext } from '../../../src/pipeline/context.js';

describe('SchemaScanner', () => {
  let repoDir: string;

  afterEach(() => {
    if (repoDir) cleanupTempRepo(repoDir);
  });

  it('detects Prisma schema and extracts model names', async () => {
    repoDir = createTempRepo({
      'prisma/schema.prisma': `
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id    Int     @id @default(autoincrement())
  email String  @unique
  name  String?
  posts Post[]
}

model Post {
  id       Int    @id @default(autoincrement())
  title    String
  author   User   @relation(fields: [authorId], references: [id])
  authorId Int
}
`,
      'src/index.ts': 'export {};',
    });

    const scanner = new SchemaScanner();
    const ctx = createScanContext(repoDir);
    const result = await scanner.scan(repoDir, ctx);

    expect(result.data.orm).toBe('prisma');
    const modelNames = result.data.models.map((m) => m.name);
    expect(modelNames).toContain('User');
    expect(modelNames).toContain('Post');
  });

  it('detects TypeORM entities from @Entity() decorator', async () => {
    repoDir = createTempRepo({
      'src/entities/user.entity.ts': `
import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm';

@Entity()
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column()
  email: string;
}
`,
      'src/entities/post.entity.ts': `
import { Entity, Column, PrimaryGeneratedColumn, ManyToOne } from 'typeorm';
import { User } from './user.entity';

@Entity()
export class Post {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  title: string;

  @ManyToOne(() => User)
  author: User;
}
`,
    });

    const scanner = new SchemaScanner();
    const ctx = createScanContext(repoDir);
    const result = await scanner.scan(repoDir, ctx);

    expect(result.data.orm).toBe('typeorm');
    const modelNames = result.data.models.map((m) => m.name);
    expect(modelNames).toContain('User');
    expect(modelNames).toContain('Post');
  });

  it('detects Django models from class Model(models.Model)', async () => {
    repoDir = createTempRepo({
      'app/models.py': `
from django.db import models

class User(models.Model):
    name = models.CharField(max_length=100)
    email = models.EmailField(unique=True)

class Post(models.Model):
    title = models.CharField(max_length=200)
    author = models.ForeignKey(User, on_delete=models.CASCADE)
`,
    });

    const scanner = new SchemaScanner();
    const ctx = createScanContext(repoDir);
    const result = await scanner.scan(repoDir, ctx);

    expect(result.data.orm).toBe('django');
    const modelNames = result.data.models.map((m) => m.name);
    expect(modelNames).toContain('User');
    expect(modelNames).toContain('Post');
  });

  it('extracts basic relationships from Prisma schema', async () => {
    repoDir = createTempRepo({
      'prisma/schema.prisma': `
model User {
  id    Int     @id @default(autoincrement())
  posts Post[]
}

model Post {
  id       Int  @id @default(autoincrement())
  author   User @relation(fields: [authorId], references: [id])
  authorId Int
}
`,
    });

    const scanner = new SchemaScanner();
    const ctx = createScanContext(repoDir);
    const result = await scanner.scan(repoDir, ctx);

    const postModel = result.data.models.find((m) => m.name === 'Post');
    expect(postModel?.relationships.length).toBeGreaterThan(0);
    expect(postModel?.relationships[0].target).toBe('User');
  });

  it('returns false from appliesTo when no schema files found', async () => {
    repoDir = createTempRepo({
      'src/index.ts': 'export {};',
    });

    const scanner = new SchemaScanner();
    expect(await scanner.appliesTo(repoDir)).toBe(false);
  });
});
