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

  it('refuses two kinds that look the same on the page', () => {
    const like = (line: 'solid' | 'dashed') =>
      aScheme().kind({ key: 'twin', sign: 'خ', line }).build();
    expect(issuesOf(like('solid'))).toEqual(['same_look']);
    expect(issuesOf(like('dashed'))).toEqual([]);
  });

  it('holds at most 1000 points in all, the most a result can store', () => {
    const more = (outOf: number) => aScheme().teacherPart('more', outOf).build();
    expect([3600, 3604].map((outOf) => issuesOf(more(outOf)))).toEqual([[], ['too_many_points']]);
  });

  it.each([
    ['parts', 5],
    ['kinds', 7],
  ] as const)('holds at most the allowed number of %s', (field, count) => {
    const body = aScheme().build();
    const many = Array.from({ length: count }, (_, i) => ({ ...body[field][0], key: `k${i}` }));
    expect(schemeBody.safeParse({ ...body, [field]: many }).success).toBe(false);
  });

  it.each([
    ['places', true],
    ['p2_x', true],
    ['', false],
    ['2p', false],
    ['Places', false],
    ['pla ces', false],
    [`p${'a'.repeat(24)}`, false],
  ])('takes «%s» as a key: %s', (key, holds) => {
    const [part] = aScheme().build().parts;
    const { kinds } = aScheme().build();
    const body = {
      ...aScheme().build(),
      parts: [{ ...part, key }],
      kinds: kinds.map((kind) => ({ ...kind, part: key })),
    };
    expect(schemeBody.safeParse(body).success).toBe(holds);
  });

  it('refuses a name or a sign that is only spaces', () => {
    const [kind] = aScheme().build().kinds;
    const withKind = (over: object) =>
      schemeBody.safeParse({ ...aScheme().build(), kinds: [{ ...kind, ...over }] }).success;
    expect(withKind({})).toBe(true);
    expect(withKind({ names: { ar: ' ', en: 'Help' } })).toBe(false);
    expect(withKind({ sign: ' ' })).toBe(false);
    expect(withKind({ sign: 'abc' })).toBe(true);
    expect(withKind({ sign: 'abcd' })).toBe(false);
  });

  it('says which list is broken, so the editor can point at it', () => {
    const pathsOf = (body: unknown) =>
      schemeBody.safeParse(body).error?.issues.map((issue) => issue.path.join('.'));
    expect(pathsOf(aScheme().kind({ key: 'x', part: 'gone' }).build())).toEqual(['kinds']);
    expect(pathsOf(aScheme().tapsPart('empty', 40).build())).toEqual(['parts']);
    expect(pathsOf(aScheme().loseAfter('gone', 3).build())).toEqual(['lose_after']);
  });

  it('refuses a field it does not know', () => {
    expect(schemeBody.safeParse({ ...aScheme().build(), color: 'red' }).success).toBe(false);
  });
});
