import { channelCardSchema, type ChannelCard, type ChannelCardType } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { ChannelCardsRepo } from './channel-cards.repo';
import type {
  CardMatch,
  CardPost,
  InviteCardPost,
  InviteCardSave,
  NewChannelCard,
  StudentsCardPost,
} from './channel-cards.types';

const rowsOf = (channels: readonly string[], v: { card: ChannelCard; body: string }) =>
  channels.map(
    (channelId): NewChannelCard => ({
      channel_id: channelId,
      sender_profile_id: null,
      sender_role: 'system',
      kind: 'card',
      card: v.card,
      body: v.body,
    }),
  );

type Of<T extends ChannelCardType> = Extract<ChannelCard, { type: T }>;
type Runs = { [T in ChannelCardType]: (card: Of<T>) => CardMatch };
const once = (): CardMatch => ({});
const runStart = (card: { starts_at?: string | undefined }): CardMatch => ({
  starts_at: card.starts_at ?? '',
});

/**
 * A lesson room card repeats once per run of the lesson (its start then), an ended card once per
 * end and a reopened card once per reopen (a room may reopen and end again); others once.
 */
const RUNS: Runs = {
  lesson_started: runStart,
  lesson_ended: (c) => ({ ...runStart(c), ...(c.ended_at && { ended_at: c.ended_at }) }),
  lesson_reopened: (c) => ({ ...runStart(c), reopen_id: c.reopen_id }),
  reschedule_request: once,
  reschedule_answer: once,
  lesson_resource: once,
  meeting_invite: once,
};
const run = <T extends ChannelCardType>(type: T, card: Of<T>): CardMatch => RUNS[type](card);
const runOf = (card: ChannelCard): CardMatch => run(card.type, card);

/**
 * Posts a lesson flow card into student channels (docs/72 Part 7). Realtime already tells the
 * channel's readers about a new row, so no other notice is needed here.
 */
@Injectable()
export class ChannelCards {
  constructor(@Inject(ChannelCardsRepo) private readonly repo: ChannelCardsRepo) {}

  /** Into the channel of every student of the lesson. */
  async post({ lessonId, card, body }: CardPost): Promise<number> {
    const parsed = channelCardSchema.parse(card);
    const channels = await this.repo.lessonChannelIds(lessonId);
    await this.repo.insert(rowsOf(channels, { card: parsed, body }));
    return channels.length;
  }

  /**
   * As post, but a channel that already holds a card of this type for this lesson gets none: an
   * event listener stays idempotent when its delivery repeats.
   */
  async postOnce({ lessonId, card, body }: CardPost): Promise<number> {
    const parsed = channelCardSchema.parse(card);
    const channels = await this.repo.lessonChannelIds(lessonId);
    if (channels.length === 0) return 0;
    const match = { type: parsed.type, lesson_id: lessonId, ...runOf(parsed) };
    const carded = new Set(await this.repo.channelsWithCard(channels, match));
    const fresh = channels.filter((c) => !carded.has(c));
    await this.repo.insert(rowsOf(fresh, { card: parsed, body }));
    return fresh.length;
  }

  /** Into each student's own channel (a meeting invite has no lesson). */
  async postToStudents({ studentIds, card, body }: StudentsCardPost): Promise<number> {
    const parsed = channelCardSchema.parse(card);
    if (studentIds.length === 0) return 0;
    const channels = await this.repo.studentChannelIds(studentIds);
    await this.repo.insert(rowsOf(channels, { card: parsed, body }));
    return channels.length;
  }

  /** As postToStudents, skipping a chat that already holds this meeting's invite. */
  async postToStudentsOnce({ studentIds, card, body }: InviteCardPost): Promise<number> {
    const parsed = channelCardSchema.parse(card);
    if (studentIds.length === 0) return 0;
    const channels = await this.repo.studentChannelIds(studentIds);
    const match = { type: card.type, meeting_id: card.meeting_id };
    const carded = new Set(await this.repo.channelsWithCard(channels, match));
    const fresh = channels.filter((c) => !carded.has(c));
    await this.repo.insert(rowsOf(fresh, { card: parsed, body }));
    return fresh.length;
  }

  /** The meeting's invite cards saved again with its values now; posts none that is missing. */
  async resaveInvite({ studentIds, card }: InviteCardSave): Promise<void> {
    if (studentIds.length === 0) return;
    const channels = await this.repo.studentChannelIds(studentIds);
    if (channels.length > 0) await this.repo.saveInvite(channels, card);
  }
}
