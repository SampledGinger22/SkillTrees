import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { ProjectType, SkillName } from '../../src/shared/types.js';

// Mock @clack/prompts before importing the module under test
vi.mock('@clack/prompts', () => ({
  multiselect: vi.fn(),
  isCancel: vi.fn(() => false),
}));

// Mock handleCancel
vi.mock('../../src/prompts/shared.js', () => ({
  handleCancel: vi.fn(),
}));

import { SMART_DEFAULTS, ALL_SKILLS, selectSkills } from '../../src/prompts/skill-selection.js';
import * as p from '@clack/prompts';
import { handleCancel } from '../../src/prompts/shared.js';

const ALL_SKILL_NAMES: SkillName[] = [
  'fix-bug',
  'add-feature',
  'add-integration',
  'create-pr',
  'review-pr',
  'document-changes',
  'spec',
  'health',
];

describe('ALL_SKILLS', () => {
  it('has exactly 8 entries', () => {
    expect(ALL_SKILLS).toHaveLength(8);
  });

  it('each entry has value, label, and hint', () => {
    for (const skill of ALL_SKILLS) {
      expect(skill).toHaveProperty('value');
      expect(skill).toHaveProperty('label');
      expect(skill).toHaveProperty('hint');
      expect(skill.label).toContain('/st:');
    }
  });

  it('covers all 8 skill names', () => {
    const values = ALL_SKILLS.map((s) => s.value);
    for (const name of ALL_SKILL_NAMES) {
      expect(values).toContain(name);
    }
  });
});

describe('SMART_DEFAULTS', () => {
  it('api gets all 8 skills', () => {
    expect(SMART_DEFAULTS['api']).toHaveLength(8);
    for (const name of ALL_SKILL_NAMES) {
      expect(SMART_DEFAULTS['api']).toContain(name);
    }
  });

  it('ui-app gets all except add-integration', () => {
    expect(SMART_DEFAULTS['ui-app']).toContain('fix-bug');
    expect(SMART_DEFAULTS['ui-app']).not.toContain('add-integration');
    expect(SMART_DEFAULTS['ui-app']).toHaveLength(7);
  });

  it('cli gets all except add-integration and review-pr', () => {
    expect(SMART_DEFAULTS['cli']).not.toContain('add-integration');
    expect(SMART_DEFAULTS['cli']).not.toContain('review-pr');
    expect(SMART_DEFAULTS['cli']).toHaveLength(6);
  });

  it('library gets all except add-integration', () => {
    expect(SMART_DEFAULTS['library']).not.toContain('add-integration');
    expect(SMART_DEFAULTS['library']).toHaveLength(7);
  });

  it('data-pipeline gets all 8 skills', () => {
    expect(SMART_DEFAULTS['data-pipeline']).toHaveLength(8);
  });

  it('monorepo gets all 8 skills', () => {
    expect(SMART_DEFAULTS['monorepo']).toHaveLength(8);
  });

  it('unknown gets all except add-integration', () => {
    expect(SMART_DEFAULTS['unknown']).not.toContain('add-integration');
    expect(SMART_DEFAULTS['unknown']).toHaveLength(7);
  });

  it('covers all 7 ProjectType values', () => {
    const projectTypes: ProjectType[] = [
      'api',
      'ui-app',
      'cli',
      'data-pipeline',
      'library',
      'monorepo',
      'unknown',
    ];
    for (const pt of projectTypes) {
      expect(SMART_DEFAULTS).toHaveProperty(pt);
      expect(Array.isArray(SMART_DEFAULTS[pt])).toBe(true);
    }
  });
});

describe('selectSkills', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('calls multiselect with correct options', async () => {
    const mockMultiselect = vi.mocked(p.multiselect);
    mockMultiselect.mockResolvedValue(['fix-bug', 'health']);

    await selectSkills('api');

    expect(mockMultiselect).toHaveBeenCalledOnce();
    const callArgs = mockMultiselect.mock.calls[0][0];
    expect(callArgs.message).toBeDefined();
    expect(callArgs.options).toHaveLength(8);
  });

  it('returns selected skills', async () => {
    const mockMultiselect = vi.mocked(p.multiselect);
    mockMultiselect.mockResolvedValue(['fix-bug', 'health']);

    const result = await selectSkills('api');
    expect(result).toEqual(['fix-bug', 'health']);
  });

  it('handles cancellation via handleCancel', async () => {
    const mockMultiselect = vi.mocked(p.multiselect);
    const cancelSymbol = Symbol('cancel');
    mockMultiselect.mockResolvedValue(cancelSymbol as unknown as string[]);
    vi.mocked(p.isCancel).mockReturnValue(true);

    await selectSkills('api');

    expect(handleCancel).toHaveBeenCalled();
  });
});
