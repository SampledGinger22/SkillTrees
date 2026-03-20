import { describe, it, expect } from 'vitest';
import {
  mergeMarkedContent,
  mergeSettingsJson,
  MARKER_START,
  MARKER_END,
} from '../../src/output/merge.js';

describe('merge', () => {
  describe('MARKER_START / MARKER_END', () => {
    it('exports correct marker strings', () => {
      expect(MARKER_START).toBe('<!-- skilltrees:generated -->');
      expect(MARKER_END).toBe('<!-- /skilltrees:generated -->');
    });
  });

  describe('mergeMarkedContent', () => {
    it('appends with markers when no markers exist in existing content', () => {
      const existing = '# My Project\n\nSome user content.';
      const generated = 'Generated rules here.';
      const result = mergeMarkedContent(existing, generated);

      expect(result).toContain('# My Project');
      expect(result).toContain('Some user content.');
      expect(result).toContain(MARKER_START);
      expect(result).toContain(generated);
      expect(result).toContain(MARKER_END);
    });

    it('preserves existing content before and after markers', () => {
      const existing = [
        '# My Project',
        '',
        'User content before.',
        '',
        MARKER_START,
        'Old generated content.',
        MARKER_END,
        '',
        'User content after.',
      ].join('\n');
      const generated = 'New generated content.';
      const result = mergeMarkedContent(existing, generated);

      expect(result).toContain('User content before.');
      expect(result).toContain('User content after.');
      expect(result).toContain('New generated content.');
      expect(result).not.toContain('Old generated content.');
    });

    it('replaces content between markers exactly', () => {
      const existing = `Before\n${MARKER_START}\nOld stuff\n${MARKER_END}\nAfter`;
      const generated = 'New stuff';
      const result = mergeMarkedContent(existing, generated);

      expect(result).toBe(`Before\n${MARKER_START}\nNew stuff\n${MARKER_END}\nAfter`);
    });

    it('handles empty existing content', () => {
      const result = mergeMarkedContent('', 'Generated content');
      expect(result).toContain(MARKER_START);
      expect(result).toContain('Generated content');
      expect(result).toContain(MARKER_END);
    });

    it('handles multi-line generated content', () => {
      const existing = `Before\n${MARKER_START}\nOld\n${MARKER_END}\nAfter`;
      const generated = 'Line 1\nLine 2\nLine 3';
      const result = mergeMarkedContent(existing, generated);

      expect(result).toContain('Line 1\nLine 2\nLine 3');
      expect(result).toContain('Before');
      expect(result).toContain('After');
    });
  });

  describe('mergeSettingsJson', () => {
    it('preserves non-SkillTrees keys like mcpServers', () => {
      const existing = JSON.stringify(
        {
          mcpServers: { myServer: { url: 'http://localhost:3000' } },
          permissions: { allow: ['Bash(old)'], deny: [] },
        },
        null,
        2,
      );

      const generated = {
        permissions: { allow: ['Bash(new)'], deny: ['Bash(rm -rf *)'] },
      };

      const result = mergeSettingsJson(existing, generated);
      const parsed = JSON.parse(result);

      expect(parsed.mcpServers).toEqual({ myServer: { url: 'http://localhost:3000' } });
      expect(parsed.permissions.allow).toEqual(['Bash(new)']);
      expect(parsed.permissions.deny).toEqual(['Bash(rm -rf *)']);
    });

    it('handles empty existing string', () => {
      const generated = { permissions: { allow: [], deny: ['Bash(rm -rf *)'] } };
      const result = mergeSettingsJson('', generated);
      const parsed = JSON.parse(result);

      expect(parsed.permissions.deny).toEqual(['Bash(rm -rf *)']);
    });

    it('handles invalid JSON existing string', () => {
      const generated = { permissions: { allow: ['Bash(test)'], deny: [] } };
      const result = mergeSettingsJson('not json {{{', generated);
      const parsed = JSON.parse(result);

      expect(parsed.permissions.allow).toEqual(['Bash(test)']);
    });

    it('returns formatted JSON with 2-space indent', () => {
      const generated = { permissions: { allow: [], deny: [] } };
      const result = mergeSettingsJson('', generated);

      // Verify 2-space indent
      expect(result).toContain('  "permissions"');
    });

    it('updates existing SkillTrees permissions', () => {
      const existing = JSON.stringify(
        {
          permissions: { allow: ['Bash(old-test)'], deny: ['Read(.env*)'] },
          customKey: 'preserved',
        },
        null,
        2,
      );

      const generated = {
        permissions: { allow: ['Bash(new-test)'], deny: ['Read(.env*)', 'Edit(.env*)'] },
      };

      const result = mergeSettingsJson(existing, generated);
      const parsed = JSON.parse(result);

      expect(parsed.permissions.allow).toEqual(['Bash(new-test)']);
      expect(parsed.permissions.deny).toEqual(['Read(.env*)', 'Edit(.env*)']);
      expect(parsed.customKey).toBe('preserved');
    });

    it('only updates keys present in generated object', () => {
      const existing = JSON.stringify(
        {
          permissions: { allow: ['Bash(test)'], deny: [] },
          mcpServers: { foo: 'bar' },
          anotherKey: 123,
        },
        null,
        2,
      );

      const generated = {
        permissions: { allow: ['Bash(new)'], deny: ['Bash(rm -rf *)'] },
      };

      const result = mergeSettingsJson(existing, generated);
      const parsed = JSON.parse(result);

      expect(parsed.mcpServers).toEqual({ foo: 'bar' });
      expect(parsed.anotherKey).toBe(123);
      expect(parsed.permissions.allow).toEqual(['Bash(new)']);
    });
  });
});
