import type { ChannelCardType } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, pgError } from '@/common/db/errors';
import type { RescheduleRequest } from './reschedule-cards.types';

const REQUEST_COLUMNS =
  'id, lesson_id, proposed_starts_at, created_by, lesson:lessons!lesson_proposals_lesson_id_fkey(starts_at, teacher:teachers(profile_id, tz), people:lesson_students(student:students(id, name, profile_id, guardian:guardians(profile_id)))), moved:lessons!lesson_proposals_new_lesson_id_fkey(starts_at)';

interface Person {
  student: { id: string; profile_id: string | null; guardian: { profile_id: string | null } };
}

/** The lesson's students whose own login or guardian login is the asker. */
const askersOf = (people: readonly Person[], asker: string | null): string[] =>
  asker === null
    ? []
    : people
        .filter(({ student }) => [student.profile_id, student.guardian.profile_id].includes(asker))
        .map(({ student }) => student.id);

interface PostedCard {
  requestId: string;
  type: ChannelCardType;
}

/** The family request and its lessons' starts, and the cards already posted (service role). */
@Injectable()
export class RescheduleCardsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** null when the request is gone (its lesson was deleted). */
  async request(id: string): Promise<RescheduleRequest | null> {
    const row = maybe(
      await this.db.from('lesson_proposals').select(REQUEST_COLUMNS).eq('id', id).maybeSingle(),
    );
    if (!row) return null;
    const { lesson } = row;
    return {
      id: row.id,
      lessonId: row.lesson_id,
      proposedStartsAt: row.proposed_starts_at,
      lessonStartsAt: lesson.starts_at,
      movedStartsAt: row.moved?.starts_at ?? null,
      askerStudentIds: askersOf(lesson.people, row.created_by),
      studentNames: lesson.people.map((p) => p.student.name),
      teacher: { profileId: lesson.teacher.profile_id, tz: lesson.teacher.tz },
    };
  }

  /** Whether a card of this type for this request is already in a channel (index 220). */
  async posted({ requestId, type }: PostedCard): Promise<boolean> {
    const { data, error } = await this.db
      .from('channel_messages')
      .select('id')
      .eq('kind', 'card')
      .eq('card->>request_id', requestId)
      .eq('card->>type', type)
      .limit(1);
    if (error) throw pgError(error);
    return data.length > 0;
  }
}
