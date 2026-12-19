import type { RingAnswer } from '@ab/shared';
import type { RouteQueryContext } from '../../../core/query';
import type { RingButtonKind, RingChip } from './lesson-ring.schemas';

export interface TeacherRingInput {
  lessonId: string;
  studentId: string;
}

export interface FamilyRingInput {
  studentId: string;
  lessonId: string;
}

export interface AnswerRingInput {
  ringId: string;
  answer: RingAnswer;
}

/** A ring read is never fresh from the cache: a sheet or card that mounts again asks the server. */
export interface RingQuery<T> {
  queryKey: unknown[];
  queryFn: (context?: RouteQueryContext) => Promise<T>;
  staleTime: 0;
}

export interface RingButtonView {
  kind: RingButtonKind;
  chip: RingChip | null;
  left: number;
}

export interface RingTimes {
  expires_at: string;
  server_now: string;
}

export interface RingChanges {
  event: 'UPDATE';
  schema: 'public';
  table: 'lesson_rings';
  filter: string;
}

export interface RingChannelLike {
  on(type: 'postgres_changes', filter: RingChanges, callback: () => void): RingChannelLike;
  subscribe(): RingChannelLike;
}

/** The part of supabase-js's realtime client the ring listens with. */
export interface RingRealtime {
  channel(topic: string): RingChannelLike;
  removeChannel(channel: RingChannelLike): Promise<unknown>;
}

export interface RingWatch {
  lessonId: string;
  onChange: () => void;
}

export interface RingLiveInput {
  lessonId: string;
  stateKey: readonly unknown[];
  ringing: boolean;
  /** nextEdgeMs of the last state; null when no edge is ahead. */
  nextEdgeMs: number | null;
}
