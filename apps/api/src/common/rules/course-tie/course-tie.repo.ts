import type { CourseTie } from '@ab/schedule';
import type { PostgrestError } from '@supabase/supabase-js';
import { z } from 'zod';
import type { Db } from '@/common/db/db.module';
import { maybe, raisedDetail } from '@/common/db/errors';
import { conflict } from '@/common/http/errors';
import type { TieQuery } from './course-tie.types';

// R-SCH-14: a course another student shares is never stopped, changed, paused or cancelled. The
// database decides and answers ids; the office reads a name.

const SHARED = 'course_unattributed';
const tieSchema = z.object({ student_id: z.string(), starts_at: z.string().nullable() });

const isoOf = (at: string | null): string | null =>
  at === null ? null : new Date(at).toISOString();

/** The tie as the database answers it ({student_id, starts_at}), with the student's name. */
export async function namedTie(db: Db, tie: unknown): Promise<CourseTie | null> {
  const found = tieSchema.nullable().parse(tie ?? null);
  if (found === null) return null;
  const read = await db.from('students').select('name').eq('id', found.student_id).maybeSingle();
  return { student: maybe(read)?.name ?? '', startsAt: isoOf(found.starts_at) };
}

export async function courseTie(db: Db, q: TieQuery): Promise<CourseTie | null> {
  const args = { p_subscription: q.subscriptionId, p_flow: q.flow };
  return namedTie(db, maybe(await db.rpc('course_tie', args)));
}

/** A pause works on the student: the first of their packages another student shares. */
export async function pauseTie(db: Db, studentId: string): Promise<CourseTie | null> {
  return namedTie(db, maybe(await db.rpc('student_pause_tie', { p_student: studentId })));
}

/** A detail without a student names nobody to take off. */
const raisedTie = (details: unknown): unknown => {
  const raised = raisedDetail(details);
  return raised?.student_id ? raised : null;
};

const refusalOf = (tie: CourseTie): Error => conflict(SHARED, { ...tie });

export function throwShared(tie: CourseTie | null): void {
  if (tie) throw refusalOf(tie);
}

/** The refusal raise_course_tie raised inside a write, with the name; null for any other error. */
export async function sharedRefusal(db: Db, error: PostgrestError): Promise<Error | null> {
  if (error.message !== SHARED) return null;
  const tie = await namedTie(db, raisedTie(error.details));
  return tie && refusalOf(tie);
}
