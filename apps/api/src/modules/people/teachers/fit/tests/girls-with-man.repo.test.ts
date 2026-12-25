import { OCCUPYING_LESSON_STATUSES } from '@ab/schedule';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeDb, type FakeResult } from '@/common/db/testing/fake-db';
import { GirlsWithManRepo } from '@/modules/people/teachers/fit/girls-with-man.repo';

const NOW = '2027-01-04T09:00:00.000Z';
const STILL_RUNS = 'status.eq.paused,ends_on.is.null,ends_on.gte.2027-01-04';
const none: FakeResult = { data: [] };
const named = (display_name_ar: string) => ({ teacher: { display_name_ar } });
const girl = (id: string) => ({ id, code: `AB-${id}` });
const inFile = (id: string, man: string) => ({ ...girl(id), ...named(man) });
const inLink = (id: string, man: string) => ({ ...girl(id), links: [{ by: named(man) }] });

const over = (file: FakeResult, rule: FakeResult, lesson: FakeResult) => {
  const fake = fakeDb({ students: [file, rule, lesson] });
  const calls = (...methods: string[]) =>
    fake.calls.filter((c) => methods.includes(c.method)).map((c) => [c.method, ...c.args]);
  return { ...fake, asked: calls, repo: new GirlsWithManRepo(fake.db) };
};

describe('GirlsWithManRepo.list: the girls whom a man teaches now', () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date(NOW), toFake: ['Date'] }));
  afterEach(() => vi.useRealTimers());

  it('names each girl once: the man in her file first, then of a rule, then of a lesson', async () => {
    const { repo } = over(
      { data: [inFile('a', 'file man')] },
      { data: [inLink('a', 'rule man'), inLink('b', 'rule man')] },
      { data: [inLink('a', 'lesson man'), inLink('b', 'lesson man'), inLink('c', 'lesson man')] },
    );
    expect(await repo.list()).toEqual([
      { id: 'a', code: 'AB-a', man: 'file man' },
      { id: 'b', code: 'AB-b', man: 'rule man' },
      { id: 'c', code: 'AB-c', man: 'lesson man' },
    ]);
  });

  it('asks for girls and men only, in a rule that still runs or a lesson ahead', async () => {
    const { repo, asked } = over(none, none, none);
    expect(await repo.list()).toEqual([]);
    const isGirl = ['eq', 'gender', 'female'];
    expect(asked('eq', 'neq', 'or', 'in', 'gt')).toEqual([
      ...[isGirl, ['eq', 'teacher.gender', 'male']],
      ...[isGirl, ['eq', 'links.by.teacher.gender', 'male'], ['neq', 'links.by.status', 'ended']],
      ['or', STILL_RUNS, { referencedTable: 'links.by' }],
      ...[isGirl, ['eq', 'links.by.teacher.gender', 'male']],
      ['in', 'links.by.status', [...OCCUPYING_LESSON_STATUSES]],
      ['gt', 'links.by.ends_at', NOW],
    ]);
  });

  it('reads one link for a girl, always the same one, and the girls in the order of codes', async () => {
    const { repo, asked } = over(none, none, none);
    await repo.list();
    const ofGirl = { referencedTable: 'links' };
    const girls = [
      ['order', 'code'],
      ['limit', 300],
    ];
    expect(asked('order', 'limit')).toEqual([
      ...girls,
      ...[['order', 'rule_id', ofGirl], ['limit', 1, ofGirl], ...girls],
      ...[['order', 'lesson_id', ofGirl], ['limit', 1, ofGirl], ...girls],
    ]);
  });

  it('stops at what the address of the students’ list can hold', async () => {
    const many = (from: number) =>
      Array.from({ length: 300 }, (_, i) => inLink(String(from + i), 'man'));
    const { repo } = over({ data: [inFile('0', 'man')] }, { data: many(1) }, { data: many(301) });
    expect(await repo.list()).toHaveLength(300);
  });
});
