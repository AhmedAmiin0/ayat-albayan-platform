import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import type { RoomCandidate } from '@/modules/messaging/reminders/plan/reminders.links';
import type { QueuedMessage } from '@/modules/messaging/reminders/queued-row';
import { SameHourLesson } from '@/modules/teaching/lesson-links';
import { ToldBeforeRepo } from './told-before.repo';
import type { Planned, ToldRow } from './told-before.types';

const ROOM = ':room';

/** A key without its lesson: the kind and whom it goes to, or whose classroom link it is. */
const withoutLesson = (key: string): string => {
  const [kind, _lesson, ...to] = key.split(':');
  return [kind, ...to].join(':');
};
const linkOf = (guardianId: string | null): string => `link:${guardianId ?? ''}`;

const buttonSchema = z.looseObject({ button: z.string() });

/**
 * The Meet room a reminder's button opens: an address of Meet's own, which no link of ours can lead
 * on to the stand-in's room. Null for every other reminder.
 */
const meetRoomOf = (sent: Pick<ToldRow, 'template_key' | 'template_params'>): string | null => {
  const isMeet = sent.template_key === 'lesson_reminder_meet';
  const button = buttonSchema.safeParse(sent.template_params).data?.button;
  return isMeet ? `meet:${button ?? ''}` : null;
};

/** What one family was told of the lessons before this one. */
const markOf = (sent: ToldRow): string[] => {
  const key = withoutLesson(sent.dedup_key ?? '');
  const room = meetRoomOf(sent);
  const extra = key.endsWith(ROOM) ? [linkOf(sent.guardian_id)] : [];
  return [key, ...extra, ...(room === null ? [] : [`${key}:${room}`])];
};

/**
 * A stand-in's lesson is a new row at the hour the family knows, so its reminders have keys of
 * their own. What already went out for the lesson it took the place of is not sent again
 * (docs/83-hr.md §5.7); the teacher's own reminder always is, because the teacher is another.
 */
@Injectable()
export class ToldBefore {
  constructor(
    private readonly repo: ToldBeforeRepo,
    private readonly sameHour: SameHourLesson,
  ) {}

  async left({ rows, candidates }: Planned): Promise<Planned> {
    const family = rows.filter((row) => row.guardian_id !== null);
    const ids = [...family.map((row) => row.lesson_id), ...candidates.map((c) => c.lessonId)];
    const marks = await this.marks([...new Set(ids.flatMap((id) => id ?? []))]);
    const has = (lessonId: string | null, mark: string): boolean =>
      marks.get(lessonId ?? '')?.has(mark) ?? false;
    const isLinkTold = (c: RoomCandidate): boolean => has(c.lessonId, withoutLesson(c.dedupKey));
    return {
      rows: rows.filter((row) => !isTold(row, (mark) => has(row.lesson_id, mark))),
      candidates: candidates.filter((c) => !isLinkTold(c)),
    };
  }

  private async marks(lessonIds: readonly string[]): Promise<ReadonlyMap<string, Set<string>>> {
    const before = await this.sameHour.before(lessonIds);
    const sent = await this.repo.sent([...new Set([...before.values()].flat())]);
    return new Map(
      [...before].map(([id, earlier]) => [
        id,
        new Set(sent.filter((row) => earlier.includes(row.lesson_id ?? '')).flatMap(markOf)),
      ]),
    );
  }
}

/** The classroom link names the hour too, so it stands for the same-day reminder. */
function isTold(row: QueuedMessage, has: (mark: string) => boolean): boolean {
  if (row.guardian_id === null) return false;
  const room = meetRoomOf(row);
  if (room !== null) return has(`${withoutLesson(row.dedup_key)}:${room}`);
  const isSameDay = row.dedup_key.startsWith('lesson_reminder:');
  return has(withoutLesson(row.dedup_key)) || (isSameDay && has(linkOf(row.guardian_id)));
}
