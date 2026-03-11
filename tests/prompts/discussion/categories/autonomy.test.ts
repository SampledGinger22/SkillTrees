import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@clack/prompts', () => ({
  intro: vi.fn(),
  outro: vi.fn(),
  log: {
    step: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    message: vi.fn(),
  },
  text: vi.fn(),
  select: vi.fn(),
  multiselect: vi.fn(),
  confirm: vi.fn(),
  isCancel: vi.fn().mockReturnValue(false),
  cancel: vi.fn(),
}));

import * as p from '@clack/prompts';
import { askAutonomy } from '../../../../src/prompts/discussion/categories/autonomy.js';

describe('askAutonomy', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(p.isCancel).mockReturnValue(false);
  });

  it('returns AutonomyAnswers with correct shape', async () => {
    vi.mocked(p.multiselect)
      .mockResolvedValueOnce(['run-tests', 'fix-lint'])
      .mockResolvedValueOnce(['modify-ci', 'push-main']);
    vi.mocked(p.select).mockResolvedValue('standard');
    vi.mocked(p.text).mockResolvedValue('No direct DB writes');

    const result = await askAutonomy();

    expect(result).toHaveProperty('shouldDo');
    expect(result).toHaveProperty('shouldNotDo');
    expect(result).toHaveProperty('trustLevel');
    expect(result).toHaveProperty('customBoundaries');
    expect(Array.isArray(result.shouldDo)).toBe(true);
    expect(Array.isArray(result.shouldNotDo)).toBe(true);
    expect(result.trustLevel).toBe('standard');
  });

  it('calls handleCancel on each prompt result', async () => {
    vi.mocked(p.multiselect)
      .mockResolvedValueOnce(['run-tests'])
      .mockResolvedValueOnce(['modify-ci']);
    vi.mocked(p.select).mockResolvedValue('strict');
    vi.mocked(p.text).mockResolvedValue('');

    await askAutonomy();

    // 2 multiselect + 1 select + 1 text = at least 4 isCancel calls
    expect(vi.mocked(p.isCancel).mock.calls.length).toBeGreaterThanOrEqual(4);
  });
});
