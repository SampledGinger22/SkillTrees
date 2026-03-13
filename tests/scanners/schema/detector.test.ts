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

  it('extracts deep fields from Prisma schema (nullable, unique, default, indexes, cascade)', async () => {
    repoDir = createTempRepo({
      'prisma/schema.prisma': `
model User {
  id        Int      @id @default(autoincrement())
  email     String   @unique
  name      String?
  role      String   @default("user")
  posts     Post[]

  @@index([email])
  @@unique([name, role])
}

model Post {
  id       Int    @id @default(autoincrement())
  title    String
  author   User   @relation(fields: [authorId], references: [id], onDelete: Cascade)
  authorId Int
}
`,
    });

    const scanner = new SchemaScanner();
    const ctx = createScanContext(repoDir);
    const result = await scanner.scan(repoDir, ctx);

    const userModel = result.data.models.find((m) => m.name === 'User');
    expect(userModel).toBeDefined();

    // nullable detection
    const nameField = userModel!.fields.find((f) => f.name === 'name');
    expect(nameField?.nullable).toBe(true);

    // unique detection
    const emailField = userModel!.fields.find((f) => f.name === 'email');
    expect(emailField?.unique).toBe(true);

    // default value detection
    const idField = userModel!.fields.find((f) => f.name === 'id');
    expect(idField?.defaultValue).toBe('autoincrement()');
    const roleField = userModel!.fields.find((f) => f.name === 'role');
    expect(roleField?.defaultValue).toBe('"user"');

    // indexes
    expect(userModel!.indexes).toBeDefined();
    expect(userModel!.indexes!.length).toBeGreaterThanOrEqual(1);
    const emailIndex = userModel!.indexes!.find((idx) => idx.columns.includes('email'));
    expect(emailIndex).toBeDefined();
    expect(emailIndex!.unique).toBe(false);
    const uniqueIndex = userModel!.indexes!.find((idx) => idx.unique === true);
    expect(uniqueIndex).toBeDefined();
    expect(uniqueIndex!.columns).toEqual(['name', 'role']);

    // cascade rules
    const postModel = result.data.models.find((m) => m.name === 'Post');
    const authorRel = postModel!.relationships.find((r) => r.target === 'User');
    expect(authorRel?.cascadeDelete).toBe('Cascade');
  });

  it('extracts @Index decorators from TypeORM entities', async () => {
    repoDir = createTempRepo({
      'src/entities/user.entity.ts': `
import { Entity, Column, PrimaryGeneratedColumn, Index } from 'typeorm';

@Entity()
@Index(['email'])
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column()
  email: string;
}
`,
    });

    const scanner = new SchemaScanner();
    const ctx = createScanContext(repoDir);
    const result = await scanner.scan(repoDir, ctx);

    const userModel = result.data.models.find((m) => m.name === 'User');
    expect(userModel).toBeDefined();
    expect(userModel!.indexes).toBeDefined();
    expect(userModel!.indexes!.length).toBeGreaterThanOrEqual(1);
  });

  it('extracts field kwargs from Django models', async () => {
    repoDir = createTempRepo({
      'app/models.py': `
from django.db import models

class User(models.Model):
    name = models.CharField(max_length=100)
    email = models.EmailField(unique=True)
    bio = models.TextField(null=True)
    role = models.CharField(max_length=50, default='member')
`,
    });

    const scanner = new SchemaScanner();
    const ctx = createScanContext(repoDir);
    const result = await scanner.scan(repoDir, ctx);

    const userModel = result.data.models.find((m) => m.name === 'User');
    expect(userModel).toBeDefined();

    const emailField = userModel!.fields.find((f) => f.name === 'email');
    expect(emailField?.unique).toBe(true);

    const bioField = userModel!.fields.find((f) => f.name === 'bio');
    expect(bioField?.nullable).toBe(true);

    const roleField = userModel!.fields.find((f) => f.name === 'role');
    expect(roleField?.defaultValue).toBe("'member'");
  });

  it('returns false from appliesTo when no schema files found', async () => {
    repoDir = createTempRepo({
      'src/index.ts': 'export {};',
    });

    const scanner = new SchemaScanner();
    expect(await scanner.appliesTo(repoDir)).toBe(false);
  });
});
