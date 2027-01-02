import type { Db } from '@/common/db/db.module';
import { maybe } from '@/common/db/errors';

/**
 * The lessons of a package still to book, for a student who was added to another student's course
 * (R-SCH-13, package_to_book in migration 20261230000120); null for everybody else, whose course is
 * counted from the package alone.
 */
export async function toBookOf(
  db: Db,
  studentId: string,
  subscriptionId: string,
): Promise<number | null> {
  const args = { p_student: studentId, p_subscription: subscriptionId };
  return maybe(await db.rpc('package_to_book', args));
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
