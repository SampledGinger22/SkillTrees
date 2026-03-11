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
import { askTribal } from '../../../../src/prompts/discussion/categories/tribal.js';

describe('askTribal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(p.isCancel).mockReturnValue(false);
  });

  it('returns TribalAnswers with correct shape', async () => {
    vi.mocked(p.text)
      .mockResolvedValueOnce('Always use the legacy API for auth')
      .mockResolvedValueOnce('Never modify the payments table directly')
      .mockResolvedValueOnce('The billing system was rewritten in 2023');

    const result = await askTribal();

    expect(result).toHaveProperty('undocumentedPatterns');
    expect(result).toHaveProperty('gotchas');
    expect(result).toHaveProperty('historicalContext');
    expect(result.undocumentedPatterns).toBe('Always use the legacy API for auth');
  });

  it('allows empty strings for all fields (all optional)', async () => {
    vi.mocked(p.text)
      .mockResolvedValueOnce('')
      .mockResolvedValueOnce('')
      .mockResolvedValueOnce('');

    const result = await askTribal();

    expect(result.undocumentedPatterns).toBe('');
    expect(result.gotchas).toBe('');
    expect(result.historicalContext).toBe('');
  });

  it('calls handleCancel on each prompt result', async () => {
    vi.mocked(p.text)
      .mockResolvedValueOnce('pattern')
      .mockResolvedValueOnce('gotcha')
      .mockResolvedValueOnce('context');

    await askTribal();

    // 3 text prompts = at least 3 isCancel calls
    expect(vi.mocked(p.isCancel).mock.calls.length).toBeGreaterThanOrEqual(3);
  });
});
