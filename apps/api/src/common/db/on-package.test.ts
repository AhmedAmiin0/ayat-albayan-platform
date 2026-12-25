import { createClient } from '@supabase/supabase-js';
import type { Database } from '@ab/db';
import { describe, expect, it, vi } from 'vitest';
import { onPackage, PACKAGE_RULE, RULE_MARK } from './on-package';

/** A client whose requests go nowhere; `sent` holds the query of each. */
function client() {
  const sent: URLSearchParams[] = [];
  const fetch = vi.fn((url: string | URL | Request) => {
    sent.push(new URL(new Request(url).url).searchParams);
    return Promise.resolve(new Response('[]', { status: 200 }));
  });
  const db = createClient<Database>('http://db.test', 'key', { global: { fetch } });
  return { db, sent };
}

describe('onPackage: the lessons that count on the private package, in the query', () => {
  it('lessons: the rule is embedded only when counted on the package, or the lesson has none', async () => {
    const { db, sent } = client();
    await onPackage(db.from('lessons').select(`id, ${PACKAGE_RULE}`)).eq('teacher_id', 't1');
    expect(sent[0]?.get('select')).toBe('id,package_rule:schedule_rules!lessons_rule_id_fkey()');
    expect(sent[0]?.get('package_rule.counted_on')).toBe('eq.package');
    expect(sent[0]?.get('or')).toBe('(rule_id.is.null,package_rule.not.is.null)');
    expect(sent[0]?.get('teacher_id')).toBe('eq.t1');
  });

  it('lessons embedded under a name: the same two filters stand on that embed', async () => {
    const { db, sent } = client();
    const select = `student_id, lesson:lessons!inner(starts_at, ${PACKAGE_RULE})` as const;
    await onPackage(db.from('lesson_students').select(select), 'lesson');
    expect(sent[0]?.get('lesson.package_rule.counted_on')).toBe('eq.package');
    expect(sent[0]?.get('lesson.or')).toBe('(rule_id.is.null,package_rule.not.is.null)');
    expect(sent[0]?.has('or')).toBe(false);
  });
});

describe('RULE_MARK: the reader asks itself', () => {
  it('every lesson comes, with the mark of its own rule', async () => {
    const { db, sent } = client();
    await db.from('lessons').select(`id, ${RULE_MARK}`);
    const query = 'id,rule:schedule_rules!lessons_rule_id_fkey(counted_on)';
    expect([...(sent[0] ?? [])]).toEqual([['select', query]]);
  });
});
