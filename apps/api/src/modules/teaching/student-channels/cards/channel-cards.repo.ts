import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { done, maybe, pgError, uniqueViolationOn } from '@/common/db/errors';
import type {
  CardMatch,
  InviteCardPost,
  InvitedStudents,
  NewChannelCard,
  StudentInvitee,
} from './channel-cards.types';

/**
 * One card per chat and subject: migration 20261228000910's index replaces 20261218000360's,
 * which stays known while a database is still before that migration.
 */
const CARD_ONCE: readonly string[] = [
  'channel_messages_card_once_v2_idx',
  'channel_messages_card_once_idx',
];
const postedBefore = (error: Parameters<typeof uniqueViolationOn>[0]): boolean =>
  CARD_ONCE.some((name) => uniqueViolationOn(error, name));

/** The lesson's student channels and the card inserts (service role). */
@Injectable()
export class ChannelCardsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** One channel per student of the lesson: the lesson's students, then their channels. */
  async lessonChannelIds(lessonId: string): Promise<string[]> {
    const { data, error } = await this.db
      .from('lesson_students')
      .select('student_id')
      .eq('lesson_id', lessonId);
    if (error) throw pgError(error);
    const ids = data.map((r) => r.student_id);
    return ids.length === 0 ? [] : this.studentChannelIds(ids);
  }

  /** Each student's channel, in one read (a student without one is left out). */
  async studentChannelIds(studentIds: readonly string[]): Promise<string[]> {
    const { data, error } = await this.db
      .from('student_channels')
      .select('id')
      .in('student_id', [...studentIds]);
    if (error) throw pgError(error);
    return data.map((r) => r.id);
  }

  /** Of these channels, the ones already holding a card with these fields. */
  async channelsWithCard(channelIds: readonly string[], match: CardMatch): Promise<string[]> {
    const { data, error } = await this.db
      .from('channel_messages')
      .select('channel_id')
      .in('channel_id', [...channelIds])
      .eq('kind', 'card')
      .contains('card', { ...match });
    if (error) throw pgError(error);
    return [...new Set(data.map((r) => r.channel_id))];
  }

  /** A meeting invitee who is a student, with the meeting's start; null otherwise. */
  async studentInvitee(inviteeId: string): Promise<StudentInvitee | null> {
    const data = maybe(await this.db
      .from('meeting_invitees')
      .select('student_id, meeting:meetings!inner(id, starts_at)')
      .eq('id', inviteeId)
      .eq('kind', 'student')
      .maybeSingle());
    const studentId = data?.student_id ?? null;
    if (!data || studentId === null) return null;
    const { id: meeting_id, starts_at } = data.meeting;
    return { student_id: studentId, meeting_id, starts_at };
  }

  /** Whatever the invitation's status: cancelling a meeting cancels them, and the card stays. */
  async invitedStudents(meetingId: string): Promise<InvitedStudents | null> {
    const data = maybe(
      await this.db
        .from('meetings')
        .select('starts_at, invitees:meeting_invitees(student_id)')
        .eq('id', meetingId)
        .maybeSingle(),
    );
    if (!data) return null;
    const studentIds = data.invitees.flatMap((i) => i.student_id ?? []);
    return { starts_at: data.starts_at, studentIds };
  }

  /** Writes even equal values: the write itself is what tells the open chats. */
  async saveInvite(channelIds: readonly string[], card: InviteCardPost['card']): Promise<void> {
    done(
      await this.db
        .from('channel_messages')
        .update({ card })
        .in('channel_id', [...channelIds])
        .eq('kind', 'card')
        .contains('card', { type: card.type, meeting_id: card.meeting_id }),
    );
  }

  /**
   * A refusal by the one-card index means another delivery of the same event posted these
   * cards in the same moment (it reads the same channels), so they are already there.
   */
  async insert(rows: readonly NewChannelCard[]): Promise<void> {
    if (rows.length === 0) return;
    const { error } = await this.db.from('channel_messages').insert([...rows]);
    if (error && !postedBefore(error)) throw pgError(error);
  }
}
