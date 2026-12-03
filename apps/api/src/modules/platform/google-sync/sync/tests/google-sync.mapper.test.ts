import { describe, expect, it } from 'vitest';
import {
  assertReads,
  isExportable,
  lessonKind,
  managedFlags,
} from '@/modules/platform/google-sync/sync/google-sync.mapper';

describe('lessonKind', () => {
  it('is trial when the rule package is trial, even for a makeup', () => {
    expect(lessonKind({ makeupOf: 'l1', rulePackage: 'trial' })).toBe('trial');
  });

  it('is makeup for a makeup lesson outside a trial', () => {
    expect(lessonKind({ makeupOf: 'l1', rulePackage: 'monthly' })).toBe('makeup');
  });

  it('is package otherwise, also with no rule', () => {
    expect(lessonKind({ makeupOf: null, rulePackage: undefined })).toBe('package');
  });
});

describe('managedFlags', () => {
  it('is neither when the view has no row', () => {
    expect(managedFlags(null)).toEqual({ origin: false, managed: false });
  });

  it('is managed but not origin for a teacher-owned calendar', () => {
    expect(managedFlags({ platform_origin: null })).toEqual({ origin: false, managed: true });
  });

  it('is both for a platform-origin lesson', () => {
    expect(managedFlags({ platform_origin: true })).toEqual({ origin: true, managed: true });
  });
});

describe('isExportable', () => {
  it('exports a submitted report no import created', () => {
    expect(isExportable('submitted', [])).toBe(true);
    expect(isExportable('submitted', null)).toBe(true);
  });

  it('never exports a draft or an imported report', () => {
    expect(isExportable('draft', [])).toBe(false);
    expect(isExportable('submitted', [{ id: 'i1' }])).toBe(false);
  });
});

describe('assertReads', () => {
  it('passes when every read succeeded', () => {
    expect(() => assertReads([['lesson', { error: null }]])).not.toThrow();
  });

  it('throws the first failed read by name', () => {
    const reads = [
      ['lesson', { error: null }],
      ['student', { error: { message: 'down' } }],
      ['teacher', { error: { message: 'other' } }],
    ] as const;
    expect(() => assertReads(reads)).toThrow('google student read failed: down');
  });
});
