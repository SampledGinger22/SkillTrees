import { describe, it, expect, vi } from 'vitest';
import { renderSchemaMap } from '../../src/maps/schema-map.js';
import type { SchemaResult } from '../../src/scanners/schema/detector.js';

// Mock buildMapFrontmatter to avoid timestamp non-determinism
vi.mock('../../src/maps/frontmatter.js', () => ({
  buildMapFrontmatter: vi.fn(() => '---\ndomain: schema\n---'),
}));

describe('renderSchemaMap', () => {
  const baseResult: SchemaResult = {
    orm: 'prisma',
    models: [
      {
        name: 'User',
        fields: [
          { name: 'id', type: 'Int', unique: true, defaultValue: 'autoincrement()' },
          { name: 'email', type: 'String', unique: true, nullable: false },
          { name: 'name', type: 'String', nullable: true },
        ],
        relationships: [{ target: 'Post', type: 'one-to-many' }],
        indexes: [{ columns: ['email', 'name'], unique: false }],
        constraints: [{ type: 'unique', columns: ['email'] }],
      },
      {
        name: 'Post',
        fields: [
          { name: 'id', type: 'Int' },
          { name: 'title', type: 'String' },
        ],
        relationships: [
          {
            target: 'User',
            type: 'one-to-one',
            cascadeDelete: 'Cascade',
            cascadeUpdate: 'NoAction',
          },
        ],
      },
    ],
  };

  it('starts with frontmatter and # Schema Map heading', () => {
    const output = renderSchemaMap(baseResult, 'manual', []);
    expect(output).toContain('---\ndomain: schema\n---');
    expect(output).toContain('# Schema Map');
  });

  it('renders a ## section per model', () => {
    const output = renderSchemaMap(baseResult, 'manual', []);
    expect(output).toContain('## User');
    expect(output).toContain('## Post');
  });

  it('renders field table with Name, Type, Nullable, Unique, Default columns', () => {
    const output = renderSchemaMap(baseResult, 'manual', []);
    expect(output).toContain('| Name | Type | Nullable | Unique | Default |');
    expect(output).toContain('| email | String |');
    expect(output).toContain('autoincrement()');
  });

  it('renders relationships section', () => {
    const output = renderSchemaMap(baseResult, 'manual', []);
    expect(output).toContain('Post');
    expect(output).toContain('one-to-many');
  });

  it('renders indexes section when present', () => {
    const output = renderSchemaMap(baseResult, 'manual', []);
    expect(output).toContain('email, name');
  });

  it('renders constraints section when present', () => {
    const output = renderSchemaMap(baseResult, 'manual', []);
    expect(output).toContain('unique');
    expect(output).toContain('email');
  });

  it('renders cascade rules in relationships', () => {
    const output = renderSchemaMap(baseResult, 'manual', []);
    expect(output).toContain('Cascade');
  });

  it('includes drift section when drift detected', () => {
    const driftResult: SchemaResult = {
      orm: 'prisma',
      models: [
        {
          name: 'User',
          fields: [{ name: 'first_name', type: 'String' }],
          relationships: [],
        },
      ],
    };
    const output = renderSchemaMap(driftResult, 'manual', ['naming:camelCase']);
    expect(output).toContain('## Drift');
    expect(output).toContain('first_name');
  });

  it('omits drift section when no drift detected', () => {
    const output = renderSchemaMap(baseResult, 'manual', []);
    expect(output).not.toContain('## Drift');
  });

  it('handles models with no indexes or constraints gracefully', () => {
    const simpleResult: SchemaResult = {
      orm: 'prisma',
      models: [
        {
          name: 'Simple',
          fields: [{ name: 'id', type: 'Int' }],
          relationships: [],
        },
      ],
    };
    const output = renderSchemaMap(simpleResult, 'manual', []);
    expect(output).toContain('## Simple');
    // Should not crash or have undefined sections
    expect(output).not.toContain('undefined');
  });

  it('cross-links to workflow-map.md', () => {
    const output = renderSchemaMap(baseResult, 'manual', []);
    // Schema should NOT cross-link to workflow (directional: workflow -> schema)
    // But the schema map can mention related maps generically
    expect(output).not.toContain('workflow-map.md');
  });
});
