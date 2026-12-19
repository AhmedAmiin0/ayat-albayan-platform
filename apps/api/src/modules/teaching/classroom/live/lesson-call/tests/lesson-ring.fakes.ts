import { vi } from 'vitest';
import type { RoomHooks } from '@/modules/teaching/classroom/live/room-hooks';
import { LessonRingEnder } from '@/modules/teaching/classroom/live/lesson-call/ending/lesson-ring.ender';
import type { RoomPerson } from '@/modules/teaching/classroom/live/lesson-call/lesson-call.types';
import type { LessonCallRepo } from '@/modules/teaching/classroom/live/lesson-call/store/lesson-call.repo';
import type { LessonRingRepo } from '@/modules/teaching/classroom/live/lesson-call/store/lesson-ring.repo';
import type { RingRow } from '@/modules/teaching/classroom/live/lesson-call/store/ring-row.schemas';
import { fakePush } from './lesson-call.fakes';

// Tests only: the ring's ends over fake repos. `ringing` are the rings still ringing; each
// update ends only those it matches, once (state = 'ringing'), as the SQL does.

/** The token the fake ring was made with, and its sha256. */
export const TOKEN = 'k'.repeat(43);
const TOKEN_HASH = 'a0484a6185b324e2f355194f334482fc79194cd805185155ddcf6804fdb9090a';

export function fakeEnder(o: { ringing?: RingRow[]; person?: RoomPerson | null } = {}) {
  let live = [...(o.ringing ?? [])];
  const end = (pick: (r: RingRow) => boolean, state: RingRow['state']) => {
    const ended = live.filter(pick).map((r) => ({ ...r, state }));
    live = live.filter((r) => !pick(r));
    return ended;
  };
  const rings = {
    byToken: vi.fn(
      async (i: { id: string; tokenHash: string; state: RingRow['state'] }) =>
        end((r) => r.id === i.id && i.tokenHash === TOKEN_HASH, i.state)[0] ?? null,
    ),
    ids: vi.fn(async (i: { ids: readonly string[]; state: RingRow['state'] }) =>
      end((r) => i.ids.includes(r.id), i.state),
    ),
    lesson: vi.fn(async (i: { lessonId: string; state: RingRow['state'] }) =>
      end((r) => r.lesson_id === i.lessonId, i.state),
    ),
    expired: vi.fn(async (now: Date) =>
      end((r) => Date.parse(r.ends_at) <= now.getTime(), 'missed'),
    ),
    ringing: vi.fn(async (lessonId: string) => live.filter((r) => r.lesson_id === lessonId)),
  };
  const people = { participant: vi.fn(async () => o.person ?? null) };
  const hooks = { register: vi.fn() };
  const pushes = fakePush();
  const ender = new LessonRingEnder(
    rings as unknown as LessonRingRepo,
    people as unknown as LessonCallRepo,
    pushes.push,
    hooks as unknown as RoomHooks,
  );
  return { ender, rings, people, hooks, ...pushes };
}
