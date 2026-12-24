import { describe, expect, it } from 'vitest';
import { schemeBody } from '..';
import { aScheme } from '../../testing';

const issuesOf = (body: unknown): string[] =>
  schemeBody.safeParse(body).error?.issues.map((issue) => issue.message) ?? [];

describe('schemeBody', () => {
  it('accepts a scheme whose kinds stand in a part that is marked by taps', () => {
    expect(issuesOf(aScheme().build())).toEqual([]);
  });

  it('refuses two parts or two kinds under one key', () => {
    const { parts, kinds, ...rest } = aScheme().build();
    expect(issuesOf({ ...rest, kinds, parts: [...parts, ...parts] })).toContain('same_key');
    expect(issuesOf({ ...rest, parts, kinds: [...kinds, ...kinds] })).toContain('same_key');
  });

  it('refuses a kind of a part that is not there, or that the teacher marks', () => {
    const byTeacher = aScheme()
      .teacherPart('performance', 40)
      .kind({ key: 'x', part: 'performance' });
    expect(issuesOf(aScheme().kind({ key: 'x', part: 'gone' }).build())).toEqual(['kind_part']);
    expect(issuesOf(byTeacher.build())).toEqual(['kind_part']);
  });

  it('refuses a part by taps that no kind takes from', () => {
    expect(issuesOf(aScheme().tapsPart('empty', 40).build())).toEqual(['part_without_kind']);
  });

  it('refuses to lose a place by a kind it does not have', () => {
    expect(issuesOf(aScheme().loseAfter('gone', 3).build())).toEqual(['lose_after_kind']);
  });

  it.each([
    ['parts', 5],
    ['kinds', 7],
  ] as const)('holds at most the allowed number of %s', (field, count) => {
    const body = aScheme().build();
    const many = Array.from({ length: count }, (_, i) => ({ ...body[field][0], key: `k${i}` }));
    expect(schemeBody.safeParse({ ...body, [field]: many }).success).toBe(false);
  });

  it('refuses a field it does not know', () => {
    expect(schemeBody.safeParse({ ...aScheme().build(), color: 'red' }).success).toBe(false);
  });
});
