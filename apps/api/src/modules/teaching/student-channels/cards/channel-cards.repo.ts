import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { pgError } from '@/common/db/errors';
import type { CardMatch, NewChannelCard } from './channel-cards.types';

/** The lesson's student channels and the card inserts (service role). */
@Injectable()
export class ChannelCardsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** One channel per student of the lesson, in one read. */
  async lessonChannelIds(lessonId: string): Promise<string[]> {
    const { data, error } = await this.db
      .from('lesson_students')
      .select('student:students!inner(channel:student_channels(id))')
      .eq('lesson_id', lessonId);
    if (error) throw pgError(error);
    return data.flatMap((r) => (r.student.channel ? [r.student.channel.id] : []));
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
      .contains('card', { type: match.type, lesson_id: match.lesson_id });
    if (error) throw pgError(error);
    return [...new Set(data.map((r) => r.channel_id))];
  }

  async insert(rows: readonly NewChannelCard[]): Promise<void> {
    if (rows.length === 0) return;
    const { error } = await this.db.from('channel_messages').insert([...rows]);
    if (error) throw pgError(error);
  }
}
