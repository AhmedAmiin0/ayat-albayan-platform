import type { LessonStatus } from '@ab/catalog';
import { CLOSED_LESSON_STATUSES, isOpenLesson } from '@ab/schedule';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { onPackage, PACKAGE_RULE } from '@/common/db/on-package';
import { readChunked, readChunkedAll } from '@/common/db/read-all';
import { EVERYBODY, notToldYet } from '@/common/rules/own-report';
import { uuidFor } from '@/modules/finance/stripe/links/link-ids';
import { RENEWAL_KEYS } from '@/modules/messaging/whatsapp';
import type { OwnMessages, RenewalLink, RenewalStudent } from './store.types';

const STUDENT_COLUMNS =
  'id, student:students!inner(id, name, status, guardian:guardians!inner(id, tz, phone_e164))' as const;
const LINK_COLUMNS =
  'id, client_request_id, status, expires_at, processing, subscription_id, created_by, token' as const;
const LESSON = `id, status, ${PACKAGE_RULE}, everybody:lesson_students(${EVERYBODY})` as const;
const UNTOLD_LESSON = `student_id, lesson:lessons!inner(${LESSON})` as const;
const CLOSED = `(${CLOSED_LESSON_STATUSES.join(',')})`;
const SENT_COLUMNS = 'dedup_key, status, error_code, error_text, expires_at' as const;

const DAY_MS = 86_400_000;
/** An older lesson without an outcome says nothing about this package any more. */
const OPEN_LESSON_DAYS = 30;

/** The request id of a renewal's link and of its package, so neither is ever made twice. */
const requestId = (id: string): string => uuidFor(`renewal:${id}`);

/** What is read about finished packages, many at once; every answer is by the package's id. */
@Injectable()
export class RenewalReadsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async students(ids: readonly string[]): Promise<Map<string, RenewalStudent>> {
    const data = await readChunked(ids, (chunk) =>
      this.db.from('subscriptions').select(STUDENT_COLUMNS).in('id', chunk),
    );
    return new Map(data.map((row) => [row.id, row.student]));
  }

  /** The id of the package made for each renewal link, attached to it or not. */
  async ownPackages(ids: readonly string[]): Promise<Map<string, string>> {
    const data = await readChunked(ids.map(requestId), (chunk) =>
      this.db.from('subscriptions').select('id, client_request_id').in('client_request_id', chunk),
    );
    const made = new Map(data.map((row) => [row.client_request_id, row.id]));
    return byPackage(ids, (id) => made.get(requestId(id)));
  }

  /** The link made for each package, also one a stopped run left without its row. */
  async links(ids: readonly string[]): Promise<Map<string, RenewalLink>> {
    const data = await readChunked(ids.map(requestId), (chunk) =>
      this.db.from('payment_links').select(LINK_COLUMNS).in('client_request_id', chunk),
    );
    const made = new Map(data.map((row) => [row.client_request_id, row]));
    return byPackage(ids, (id) => made.get(requestId(id)));
  }

  /** Students with an open pause, also one planned from a later day. */
  async pausedStudents(studentIds: readonly string[]): Promise<Set<string>> {
    const data = await readChunked(studentIds, (chunk) =>
      this.db
        .from('course_pauses')
        .select('student_id')
        .in('student_id', chunk)
        .is('resumed_at', null),
    );
    return new Set(data.map((row) => row.student_id));
  }

  /**
   * Students with an ended lesson of a package that nobody spoke for yet: it has no outcome, or its
   * outcome is the word of another family's report (own-report). Their own report writes an
   * attendance, so a child it was sent for is settled whatever the lesson's status.
   */
  async openLessonStudents(studentIds: readonly string[], now: Date): Promise<Set<string>> {
    const since = new Date(now.getTime() - OPEN_LESSON_DAYS * DAY_MS).toISOString();
    const untold = await readChunkedAll(studentIds, (chunk, from, to) =>
      onPackage(
        this.db
          .from('lesson_students')
          .select(UNTOLD_LESSON)
          .in('student_id', chunk)
          .is('attendance', null)
          .eq('chargeable', true)
          .not('lesson.status', 'in', CLOSED)
          .gte('lesson.starts_at', since)
          .lte('lesson.ends_at', now.toISOString()),
        'lesson',
      )
        .order('lesson_id')
        .order('student_id')
        .range(from, to),
    );
    return new Set(untold.filter(isUnsettled).map((row) => row.student_id));
  }

  /** Our own messages about each package; no row of anybody else has these keys. */
  async sent(ids: readonly string[]): Promise<Map<string, OwnMessages>> {
    const { link, finished, reply } = RENEWAL_KEYS;
    const keys = ids.flatMap((id) => [link, finished, reply].map((prefix) => `${prefix}${id}`));
    const data = await readChunked(keys, (chunk) =>
      this.db.from('messages').select(SENT_COLUMNS).in('dedup_key', chunk),
    );
    const under = (key: string) => data.find((row) => row.dedup_key === key) ?? null;
    const own = (id: string): OwnMessages => ({
      link: under(`${link}${id}`),
      notice: under(`${finished}${id}`),
      reply: under(`${reply}${id}`),
    });
    return new Map(ids.map((id) => [id, own(id)]));
  }
}

interface UntoldLesson {
  lesson: { status: LessonStatus; everybody: Parameters<typeof notToldYet>[1] };
}

/** Only lessons counted on a package are read, which is what no rule means to notToldYet. */
const isUnsettled = ({ lesson }: UntoldLesson): boolean =>
  isOpenLesson(lesson.status) || notToldYet(null, lesson.everybody);

const byPackage = <T>(ids: readonly string[], of: (id: string) => T | undefined): Map<string, T> =>
  new Map(
    ids.flatMap((id) => {
      const found = of(id);
      return found === undefined ? [] : [[id, found] as const];
    }),
  );
