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
import { askCompliance } from '../../../../src/prompts/discussion/categories/compliance.js';

describe('askCompliance', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(p.isCancel).mockReturnValue(false);
  });

  it('returns ComplianceAnswers with frameworks and consequences when compliance applies', async () => {
    vi.mocked(p.confirm).mockResolvedValue(true);
    vi.mocked(p.multiselect).mockResolvedValue(['hipaa', 'soc2']);
    vi.mocked(p.text).mockResolvedValue('Annual audit required');

    const result = await askCompliance();

    expect(result).toHaveProperty('frameworks');
    expect(result).toHaveProperty('consequences');
    expect(result).toHaveProperty('customRequirements');
    expect(Array.isArray(result.frameworks)).toBe(true);
    expect(result.frameworks).toContain('hipaa');
    expect(result.frameworks).toContain('soc2');
    // Consequences should be populated for selected frameworks
    expect(result.consequences.length).toBeGreaterThan(0);
  });

  it('skips entirely when user says no compliance', async () => {
    vi.mocked(p.confirm).mockResolvedValue(false);

    const result = await askCompliance();

    expect(result.frameworks).toEqual([]);
    expect(result.consequences).toEqual([]);
    expect(result.customRequirements).toBe('');
    // multiselect should NOT have been called
    expect(p.multiselect).not.toHaveBeenCalled();
  });

  it('shows consequence preview for each selected framework', async () => {
    vi.mocked(p.confirm).mockResolvedValue(true);
    vi.mocked(p.multiselect).mockResolvedValue(['hipaa']);
    vi.mocked(p.text).mockResolvedValue('');

    await askCompliance();

    // Should have called p.log.info to display consequences
    expect(p.log.info).toHaveBeenCalled();
    const infoMessages = vi.mocked(p.log.info).mock.calls.map((c) => String(c[0]));
    const hasConsequence = infoMessages.some(
      (msg) => msg.toLowerCase().includes('hipaa') || msg.toLowerCase().includes('phi'),
    );
    expect(hasConsequence).toBe(true);
  });

  it('calls handleCancel on each prompt result', async () => {
    vi.mocked(p.confirm).mockResolvedValue(true);
    vi.mocked(p.multiselect).mockResolvedValue(['gdpr']);
    vi.mocked(p.text).mockResolvedValue('');

    await askCompliance();

    // confirm + multiselect + text = at least 3 isCancel calls
    expect(vi.mocked(p.isCancel).mock.calls.length).toBeGreaterThanOrEqual(3);
  });
});
