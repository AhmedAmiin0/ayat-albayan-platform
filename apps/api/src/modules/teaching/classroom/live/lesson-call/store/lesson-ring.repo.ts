import type { LessonRingState } from '@ab/schedule';
import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { DB, type Db } from '@/common/db/db.module';
import { rows } from '@/common/db/errors';
import { ringRowSchema, type RingRow } from './ring-row.schemas';
import { RING_SELECT } from './ring-select';

type Ended = Exclude<LessonRingState, 'ringing'>;

interface ByToken {
  id: string;
  tokenHash: string;
  state: Ended;
  at: string;
}

interface ByIds {
  ids: readonly string[];
  state: Ended;
  at: string;
}

interface ByLesson {
  lessonId: string;
  state: Ended;
  at: string;
}

const RINGING: LessonRingState = 'ringing';
/** A lesson rings at most its students' two sides a few times a day. */
const LIMIT = 50;
const parsed = (data: unknown): RingRow[] => z.array(ringRowSchema).parse(data);

/**
 * The ends of a ring (docs/79 §2). Every update matches state = 'ringing', so a ring ends once
 * whatever path comes second, and each returns only the rings it ended (one cancel each). The
 * table's trigger enqueues lesson_ring.updated per change.
 */
@Injectable()
export class LessonRingRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** The token's ring, still ringing, else null: used, wrong or ended all read the same. */
  async byToken(input: ByToken): Promise<RingRow | null> {
    const data = rows(
      await this.db
        .from('lesson_rings')
        .update({ state: input.state, ended_at: input.at })
        .match({ id: input.id, state: RINGING, decline_token_hash: input.tokenHash })
        .select(RING_SELECT),
    );
    return parsed(data)[0] ?? null;
  }

  async ids(input: ByIds): Promise<RingRow[]> {
    if (input.ids.length === 0) return [];
    return parsed(
      rows(
        await this.db
          .from('lesson_rings')
          .update({ state: input.state, ended_at: input.at })
          .in('id', [...input.ids])
          .eq('state', RINGING)
          .select(RING_SELECT),
      ),
    );
  }

  async lesson(input: ByLesson): Promise<RingRow[]> {
    return parsed(
      rows(
        await this.db
          .from('lesson_rings')
          .update({ state: input.state, ended_at: input.at })
          .match({ lesson_id: input.lessonId, state: RINGING })
          .select(RING_SELECT),
      ),
    );
  }

  /** Rings whose time ran out: missed (the per-minute job). */
  async expired(now: Date): Promise<RingRow[]> {
    const at = now.toISOString();
    return parsed(
      rows(
        await this.db
          .from('lesson_rings')
          .update({ state: 'missed', ended_at: at })
          .eq('state', RINGING)
          .lte('ends_at', at)
          .select(RING_SELECT),
      ),
    );
  }

  async ringing(lessonId: string): Promise<RingRow[]> {
    return parsed(
      rows(
        await this.db
          .from('lesson_rings')
          .select(RING_SELECT)
          .match({ lesson_id: lessonId, state: RINGING })
          .limit(LIMIT),
      ),
    );
  }
}
