import { HttpException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import {
  assertClashesOverridden,
  overrideReasonOf,
} from '@/modules/teaching/lessons/reschedule/clash-override';

const CLASH = [{ kind: 'teacher_busy', startsAt: '2026-10-04T14:00:00.000Z' }];
const OVERRIDE = { reason: 'agreed with the family' };

describe('assertClashesOverridden (R-SCH-04)', () => {
  it('a clash without an override: 409 conflict with the clashes', () => {
    let thrown: unknown;
    try {
      assertClashesOverridden(CLASH, undefined);
    } catch (e) {
      thrown = e;
    }
    expect(thrown).toBeInstanceOf(HttpException);
    const e = thrown instanceof HttpException ? thrown : undefined;
    expect(e?.getStatus()).toBe(409);
    expect(e?.getResponse()).toEqual({ code: 'conflict', message: 'conflict', conflicts: CLASH });
  });

  it('a clash with an override, or no clash at all: passes', () => {
    expect(() => assertClashesOverridden(CLASH, OVERRIDE)).not.toThrow();
    expect(() => assertClashesOverridden([], undefined)).not.toThrow();
  });
});

describe('overrideReasonOf', () => {
  it('a clash with an override keeps its reason', () => {
    expect(overrideReasonOf(CLASH, OVERRIDE)).toBe('agreed with the family');
  });

  it.each([
    ['no clash, an override given', [], OVERRIDE],
    ['a clash, no override', CLASH, undefined],
    ['no clash, no override', [], undefined],
  ])('%s: null', (_name, conflicts, override) => {
    expect(overrideReasonOf(conflicts, override)).toBeNull();
  });
});
