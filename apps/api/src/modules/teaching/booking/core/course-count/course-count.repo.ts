import { OPEN_LESSON_STATUSES } from '@ab/schedule';
import { localDateIn } from '@ab/time';
import type { Db } from '@/common/db/db.module';
import { one, rows } from '@/common/db/errors';
import { leftToBook } from './course-count';
import type { BookedLesson, CountsFrom } from './course-count.types';

const LESSON =
  'id, starts_at, ends_at, status, instant, makeup_of_id, rule:schedule_rules!lessons_rule_id_fkey(package)';
const SHARED_PLACE =
  'counted, lesson:lessons!inner(rule:schedule_rules!lessons_rule_id_fkey!inner(sub:subscriptions!inner(student_id)))';
/** More open lessons than any student has ahead. */
const AHEAD_READ = 500;

interface PackageRow {
  status: string;
  cancel_kind: string | null;
  starts_on: string;
}

const isStopped = (p: PackageRow): boolean => p.cancel_kind === 'stopped';
/** As v_package_lessons: a stopped package still counts, one made by mistake does not. */
const startsCount = (p: PackageRow): boolean => p.status !== 'cancelled' || isStopped(p);

/** The first day a package of the student counts from; undefined without one. */
export const firstDay = (packages: readonly PackageRow[]): string | undefined =>
  packages
    .filter(startsCount)
    .map((p) => p.starts_on)
    .sort()[0];

/** The open lessons that will count on a package, none before `from` (as in its balance). */
export async function countedAhead(
  db: Db,
  studentId: string,
  from: CountsFrom,
): Promise<BookedLesson[]> {
  const read = await db
    .from('lesson_students')
    .select(`lesson:lessons!inner(${LESSON})` as const)
    .eq('student_id', studentId)
    .eq('chargeable', true)
    .in('lesson.status', [...OPEN_LESSON_STATUSES])
    .gt('lesson.ends_at', new Date().toISOString())
    .eq('lesson.instant', false)
    .is('lesson.makeup_of_id', null)
    .limit(AHEAD_READ);
  return rows(read)
    .map(({ lesson }) => lesson)
    .filter((l) => l.rule?.package !== 'trial')
    .filter((l) => localDateIn(new Date(l.starts_at), from.tz) >= from.day)
    .map(({ id, starts_at }) => ({ id, starts_at }));
}

/** Had the student ever a counted place on the course of another student's package? */
async function hasSharedPlace(db: Db, studentId: string): Promise<boolean> {
  const read = await db
    .from('lesson_students')
    .select(SHARED_PLACE)
    .eq('student_id', studentId)
    .eq('counted', true)
    .neq('lesson.rule.sub.student_id', studentId)
    .limit(1);
  return rows(read).length > 0;
}

/** The student's packages in the order they pay; a stopped one pays no lesson ahead. */
async function packagesOf(db: Db, studentId: string) {
  const [subs, balances] = await Promise.all([
    db
      .from('subscriptions')
      .select('id, status, cancel_kind, starts_on')
      .eq('student_id', studentId)
      .order('starts_on')
      .order('created_at')
      .order('id'),
    db
      .from('v_subscription_balance')
      .select('subscription_id, remaining')
      .eq('student_id', studentId),
  ]);
  const left = new Map(rows(balances).map((b) => [b.subscription_id, b.remaining ?? 0]));
  return rows(subs)
    .filter(startsCount)
    .map((p) => ({ ...p, left: isStopped(p) ? 0 : (left.get(p.id) ?? 0) }));
}

async function tzOf(db: Db, studentId: string): Promise<string> {
  return one(await db.from('students').select('tz').eq('id', studentId).maybeSingle()).tz;
}

/**
 * The lessons of a package still to book, for a student who was added to another student's course
 * (R-SCH-13); null for everybody else, whose course is counted from the package alone.
 */
export async function toBookOf(
  db: Db,
  studentId: string,
  subscriptionId: string,
): Promise<number | null> {
  if (!(await hasSharedPlace(db, studentId))) return null;
  const [packages, tz] = await Promise.all([packagesOf(db, studentId), tzOf(db, studentId)]);
  const ahead = await countedAhead(db, studentId, { day: firstDay(packages) ?? '', tz });
  return leftToBook({ packages, id: subscriptionId, ahead: ahead.length });
}

/** The package with that count on it, as the wizards and the two booking paths read it. */
export async function withToBook<S extends { id: string }>(
  db: Db,
  studentId: string,
  sub: S,
): Promise<S & { lessons_to_book?: number }> {
  const left = await toBookOf(db, studentId, sub.id);
  return left === null ? sub : { ...sub, lessons_to_book: left };
}
