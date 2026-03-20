import { describe, it, expect } from 'vitest';
import { ScannerError, PipelineError, isUserCancel } from '../../src/shared/errors.js';

describe('ScannerError', () => {
  it('has correct name and scannerName', () => {
    const err = new ScannerError('StackScanner', 'boom');
    expect(err.name).toBe('ScannerError');
    expect(err.scannerName).toBe('StackScanner');
    expect(err.message).toBe('boom');
  });

  it('is an instance of Error', () => {
    const err = new ScannerError('test', 'msg');
    expect(err).toBeInstanceOf(Error);
  });
});

describe('PipelineError', () => {
  it('has correct name and message', () => {
    const err = new PipelineError('pipeline broke');
    expect(err.name).toBe('PipelineError');
    expect(err.message).toBe('pipeline broke');
  });

  it('is an instance of Error', () => {
    const err = new PipelineError('msg');
    expect(err).toBeInstanceOf(Error);
  });
});

describe('isUserCancel', () => {
  it('returns true for object with truthy isCancel', () => {
    expect(isUserCancel({ isCancel: true })).toBe(true);
  });

  it('returns false for object with falsy isCancel', () => {
    expect(isUserCancel({ isCancel: false })).toBe(false);
    expect(isUserCancel({ isCancel: 0 })).toBe(false);
  });

  it('returns false for non-object inputs', () => {
    expect(isUserCancel(null)).toBe(false);
    expect(isUserCancel(undefined)).toBe(false);
    expect(isUserCancel('string')).toBe(false);
    expect(isUserCancel(42)).toBe(false);
  });

  it('returns false for object without isCancel', () => {
    expect(isUserCancel({ other: true })).toBe(false);
  });
});
