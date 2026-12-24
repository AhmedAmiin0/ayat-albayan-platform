import { randomUUID } from 'node:crypto';
import { rolledBack, type Tx } from '../core/rls';

// Rows and reads of migration 20261229000700 (docs/80) for its SQL specs.

/** What room_server_state answers. */
interface State {
  server: string | null;
  used_minutes: number;
  unheard: boolean;
  tried: boolean;
  others_waiting: boolean;
  just_left: boolean;
  quiet: boolean;
}

export const stateOf = async (tx: Tx, room = 'none', person = 'p1'): Promise<State | undefined> =>
  (await tx<State[]>`select * from public.room_server_state(${room}, ${person})`)[0];

/** A stay in room «r» that began `ago` before now; `left` ago it ended (null: still open). */
export const stay = (tx: Tx, ago: string, left: string | null) =>
  tx`insert into public.livekit_cloud_sessions (sid, room, joined_at, left_at)
    values (${randomUUID()}, 'r', now() - ${ago}::interval, now() - ${left}::interval)`;

interface Token {
  room: string;
  ago: string;
  person?: string;
}

/** A LiveKit Cloud token given `ago` before now. */
export const token = (tx: Tx, { room, ago, person = 'p1' }: Token) =>
  tx`insert into public.livekit_cloud_tokens (room, person, given_at)
    values (${room}, ${person}, now() - ${ago}::interval)`;

/** The whole minutes of a stay from `ago` to `left` ago that fall in this UTC month. */
export const inMonth = async (tx: Tx, ago: string, left: string): Promise<number> => {
  const [row] = await tx<{ m: number }[]>`select ceil(extract(epoch from greatest('0'::interval,
    now() - ${left}::interval - greatest(now() - ${ago}::interval,
      date_trunc('month', now() at time zone 'utc') at time zone 'utc'))) / 60)::int as m`;
  return row?.m ?? -1;
};

/** Each spec starts from no rooms, tokens or stays; the transaction is rolled back. */
export const onEmpty = (run: (tx: Tx) => Promise<void>) =>
  rolledBack(async (tx) => {
    await tx`delete from public.livekit_cloud_sessions`;
    await tx`delete from public.livekit_cloud_tokens`;
    await tx`delete from public.room_servers`;
    await run(tx);
  });
