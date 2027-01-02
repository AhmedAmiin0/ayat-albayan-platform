import { currentPackage } from '@ab/money';
import { OPEN_LESSON_STATUSES } from '@ab/schedule';
import { localDateIn } from '@ab/time';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { one, rows } from '@/common/db/errors';
import type { BookedLesson, PackageAhead } from './lesson-places.types';

const LESSON =
  'id, starts_at, ends_at, status, instant, makeup_of_id, rule:schedule_rules!lessons_rule_id_fkey(package)';
const RUNNING: readonly string[] = ['active', 'unpaid'];
/** More open lessons than any student has ahead. */
const AHEAD_READ = 500;

interface PackageRow {
  status: string;
  cancel_kind: string | null;
  starts_on: string;
}

/** As v_package_lessons: a stopped package still counts, one made by mistake does not. */
const startsCount = (p: PackageRow): boolean =>
  p.status !== 'cancelled' || p.cancel_kind === 'stopped';

const firstDay = (packages: readonly PackageRow[]): string | undefined =>
  packages
    .filter(startsCount)
    .map((p) => p.starts_on)
    .sort()[0];

/** What the form says of the money and the files before it is saved. */
@Injectable()
export class PlaceFactsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async tzOf(studentId: string): Promise<string> {
    const read = this.db.from('students').select('tz').eq('id', studentId).maybeSingle();
    return one(await read).tz;
  }

  /** The student's running package and the lessons it has left; null without one. */
  async packageOf(studentId: string): Promise<PackageAhead | null> {
    const packages = rows(
      await this.db
        .from('subscriptions')
        .select('id, status, cancel_kind, starts_on')
        .eq('student_id', studentId)
        .order('starts_on', { ascending: false })
        .order('created_at', { ascending: false }),
    );
    const current = currentPackage(packages);
    if (!current || !RUNNING.includes(current.status)) return null;
    const balance = one(
      await this.db
        .from('v_subscription_balance')
        .select('remaining, lessons_total')
        .eq('subscription_id', current.id)
        .maybeSingle(),
    );
    return {
      lessons_left: balance.remaining ?? 0,
      lessons_total: balance.lessons_total ?? 0,
      starts_on: firstDay(packages) ?? current.starts_on,
    };
  }

  /** The open lessons that will count on it, none before `from` (the same rules as its balance). */
  async booked(studentId: string, from: { day: string; tz: string }): Promise<BookedLesson[]> {
    const read = await this.db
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

  /** Those of these lessons with files, links or voice notes their families see. */
  async withFiles(lessonIds: readonly string[]): Promise<string[]> {
    const [files, resources] = await Promise.all([
      this.db
        .from('lesson_files')
        .select('lesson_id')
        .in('lesson_id', [...lessonIds])
        .eq('visible_to_family', true)
        .limit(AHEAD_READ),
      this.db
        .from('lesson_resources')
        .select('lesson_id')
        .in('lesson_id', [...lessonIds])
        .is('deleted_at', null)
        .limit(AHEAD_READ),
    ]);
    return [...new Set([...rows(files), ...rows(resources)].map((f) => f.lesson_id))];
  }
}
