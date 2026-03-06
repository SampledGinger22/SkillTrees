import { join } from 'node:path';
import type { Scanner, ScanResult } from '../types.js';
import type { ScanContext } from '../../pipeline/context.js';
import { discoverFiles, readFileContent, fileExists } from '../../shared/fs.js';

export interface SchemaModel {
  name: string;
  fields: Array<{ name: string; type: string }>;
  relationships: Array<{ target: string; type: 'one-to-one' | 'one-to-many' | 'many-to-many' }>;
}

export interface SchemaResult {
  orm: string;
  models: SchemaModel[];
}

/**
 * Parse Prisma schema.prisma file to extract models, fields, and relationships.
 */
function parsePrismaSchema(content: string): SchemaModel[] {
  const models: SchemaModel[] = [];
  const modelRegex = /model\s+(\w+)\s*\{([^}]+)\}/g;

  let match;
  while ((match = modelRegex.exec(content)) !== null) {
    const modelName = match[1];
    const body = match[2];
    const fields: Array<{ name: string; type: string }> = [];
    const relationships: Array<{ target: string; type: 'one-to-one' | 'one-to-many' | 'many-to-many' }> = [];

    const lines = body.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('//'));

    for (const line of lines) {
      const fieldMatch = line.match(/^(\w+)\s+(\w+)(\[\])?\s*/);
      if (!fieldMatch) continue;

      const [, fieldName, fieldType, isArray] = fieldMatch;

      // Skip Prisma directives that aren't real fields
      if (fieldName.startsWith('@') || fieldName.startsWith('@@')) continue;

      fields.push({ name: fieldName, type: isArray ? `${fieldType}[]` : fieldType });

      // Check for @relation directive
      if (line.includes('@relation')) {
        const relType = isArray ? 'one-to-many' : 'one-to-one';
        relationships.push({ target: fieldType, type: relType });
      } else if (isArray) {
        // Array type without explicit @relation is still a relationship
        // Only if the type starts with uppercase (model reference, not scalar)
        if (fieldType[0] === fieldType[0].toUpperCase() && fieldType[0] !== fieldType[0].toLowerCase()) {
          relationships.push({ target: fieldType, type: 'one-to-many' });
        }
      }
    }

    models.push({ name: modelName, fields, relationships });
  }

  return models;
}

/**
 * Parse TypeORM entity files to extract class names and basic fields.
 */
function parseTypeORMEntity(content: string, fileName: string): SchemaModel | null {
  const entityMatch = content.match(/@Entity\(\)\s*\n\s*export\s+class\s+(\w+)/);
  if (!entityMatch) return null;

  const modelName = entityMatch[1];
  const fields: Array<{ name: string; type: string }> = [];
  const relationships: Array<{ target: string; type: 'one-to-one' | 'one-to-many' | 'many-to-many' }> = [];

  // Extract @Column fields
  const columnRegex = /@(?:Column|PrimaryGeneratedColumn|PrimaryColumn)\([^)]*\)\s*\n?\s*(\w+)\s*:\s*(\w+)/g;
  let colMatch;
  while ((colMatch = columnRegex.exec(content)) !== null) {
    fields.push({ name: colMatch[1], type: colMatch[2] });
  }

  // Extract relationships
  const relRegex = /@(OneToOne|OneToMany|ManyToOne|ManyToMany)\(\(\)\s*=>\s*(\w+)/g;
  let relMatch;
  while ((relMatch = relRegex.exec(content)) !== null) {
    const relTypeMap: Record<string, 'one-to-one' | 'one-to-many' | 'many-to-many'> = {
      OneToOne: 'one-to-one',
      OneToMany: 'one-to-many',
      ManyToOne: 'one-to-many',
      ManyToMany: 'many-to-many',
    };
    relationships.push({
      target: relMatch[2],
      type: relTypeMap[relMatch[1]] ?? 'one-to-many',
    });
  }

  return { name: modelName, fields, relationships };
}

/**
 * Parse Django models.py to extract model classes and fields.
 */
function parseDjangoModels(content: string): SchemaModel[] {
  const models: SchemaModel[] = [];
  // Split content by class definitions and process each block
  const classStarts = [...content.matchAll(/class\s+(\w+)\(models\.Model\)\s*:/g)];

  for (let i = 0; i < classStarts.length; i++) {
    const classMatch = classStarts[i];
    const modelName = classMatch[1];
    const bodyStart = classMatch.index! + classMatch[0].length;
    const bodyEnd = i + 1 < classStarts.length ? classStarts[i + 1].index! : content.length;
    const body = content.slice(bodyStart, bodyEnd);
    const fields: Array<{ name: string; type: string }> = [];
    const relationships: Array<{ target: string; type: 'one-to-one' | 'one-to-many' | 'many-to-many' }> = [];

    const lines = body.split('\n').map((l) => l.trim()).filter((l) => l);

    for (const line of lines) {
      const fieldMatch = line.match(/^(\w+)\s*=\s*models\.(\w+)\(/);
      if (!fieldMatch) continue;

      const [, fieldName, fieldType] = fieldMatch;
      fields.push({ name: fieldName, type: fieldType });

      if (fieldType === 'ForeignKey' || fieldType === 'OneToOneField') {
        const targetMatch = line.match(/models\.\w+\((\w+)/);
        if (targetMatch) {
          relationships.push({
            target: targetMatch[1],
            type: fieldType === 'OneToOneField' ? 'one-to-one' : 'one-to-many',
          });
        }
      } else if (fieldType === 'ManyToManyField') {
        const targetMatch = line.match(/models\.ManyToManyField\((\w+)/);
        if (targetMatch) {
          relationships.push({ target: targetMatch[1], type: 'many-to-many' });
        }
      }
    }

    models.push({ name: modelName, fields, relationships });
  }

  return models;
}

export class SchemaScanner implements Scanner<SchemaResult> {
  name = 'schema-detector';
  category = 'schema' as const;

  async appliesTo(repoRoot: string): Promise<boolean> {
    // Check for Prisma
    if (await fileExists(join(repoRoot, 'prisma/schema.prisma'))) return true;

    // Check for TypeORM entities
    const entityFiles = await discoverFiles(repoRoot, ['**/*.entity.ts', '**/*.entity.js']);
    if (entityFiles.length > 0) return true;

    // Check for Django models
    const djangoFiles = await discoverFiles(repoRoot, ['**/models.py']);
    if (djangoFiles.length > 0) {
      // Verify at least one has models.Model
      for (const f of djangoFiles) {
        const content = await readFileContent(join(repoRoot, f));
        if (content?.includes('models.Model')) return true;
      }
    }

    return false;
  }

  async scan(
    repoRoot: string,
    _context: ScanContext,
  ): Promise<ScanResult<SchemaResult>> {
    // Try Prisma first
    const prismaPath = join(repoRoot, 'prisma/schema.prisma');
    const prismaContent = await readFileContent(prismaPath);
    if (prismaContent) {
      const models = parsePrismaSchema(prismaContent);
      return {
        data: { orm: 'prisma', models },
        confidence: 'MEDIUM',
        warnings: [],
        errors: [],
      };
    }

    // Try TypeORM
    const entityFiles = await discoverFiles(repoRoot, ['**/*.entity.ts', '**/*.entity.js']);
    if (entityFiles.length > 0) {
      const models: SchemaModel[] = [];
      for (const f of entityFiles) {
        const content = await readFileContent(join(repoRoot, f));
        if (content) {
          const model = parseTypeORMEntity(content, f);
          if (model) models.push(model);
        }
      }
      return {
        data: { orm: 'typeorm', models },
        confidence: 'MEDIUM',
        warnings: [],
        errors: [],
      };
    }

    // Try Django
    const djangoFiles = await discoverFiles(repoRoot, ['**/models.py']);
    const allModels: SchemaModel[] = [];
    for (const f of djangoFiles) {
      const content = await readFileContent(join(repoRoot, f));
      if (content?.includes('models.Model')) {
        allModels.push(...parseDjangoModels(content));
      }
    }
    if (allModels.length > 0) {
      return {
        data: { orm: 'django', models: allModels },
        confidence: 'MEDIUM',
        warnings: [],
        errors: [],
      };
    }

    return {
      data: { orm: 'unknown', models: [] },
      confidence: 'LOW',
      warnings: ['No ORM schema detected'],
      errors: [],
    };
  }
}
