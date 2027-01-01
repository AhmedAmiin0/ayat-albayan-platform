import { randomUUID } from 'node:crypto';
import type { Tx } from '../../support/core/rls';

// Shared by the classroom-servers SQL specs (migration 20261229000700, docs/80); Playwright only
// runs *.spec.ts.

export interface State {
  server: string | null;
  used_minutes: number;
  unheard: boolean;
}

export const stateOf = async (tx: Tx, room = 'none'): Promise<State | undefined> =>
  (
    await tx<State[]>`select server, used_minutes, unheard
    from public.room_server_state(${room})`
  )[0];

/** A stay that began `ago` before now; `left` ago it ended (null: still open). */
export const stay = (tx: Tx, ago: string, left: string | null) =>
  tx`insert into public.livekit_cloud_sessions (sid, room, joined_at, left_at)
    values (${randomUUID()}, 'r', now() - ${ago}::interval, now() - ${left}::interval)`;

/** A room first opened on LiveKit Cloud `ago` before now. */
export const cloudRoom = (tx: Tx, room: string, ago: string) =>
  tx`insert into public.room_servers (room, server, opened_on, pinned_at)
    values (${room}, 'cloud', 'cloud', now() - ${ago}::interval)`;

/** Minutes from the start of this UTC month to the transaction's now(). */
export const minutesIntoMonth = async (tx: Tx): Promise<number> => {
  const [row] = await tx<{ m: number }[]>`select floor(extract(epoch from
    now() - date_trunc('month', now() at time zone 'utc') at time zone 'utc') / 60)::int as m`;
  return row?.m ?? 0;
};

export const emptyAll = async (tx: Tx): Promise<void> => {
  await tx`delete from public.livekit_cloud_sessions`;
  await tx`delete from public.room_servers`;
};
