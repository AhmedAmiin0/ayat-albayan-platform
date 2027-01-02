import type { Sql } from 'postgres';
import { errorCode, errorMessage } from '../../core/db-error';
import type { Tx } from '../../core/rls';
import { withSql } from '../../core/schedule';

// Two real sessions for the contacts race specs: committed rows, removed by dropChat.

/** A promise and its resolver, to order two sessions. */
export function gate(): { wait: Promise<void>; open: () => void } {
  let open = (): void => undefined;
  const wait = new Promise<void>((resolve) => {
    open = resolve;
  });
  return { wait, open };
}

/** Waits until the backend `pid()` waits on a lock, or its work is `done()`, or about 5 s. */
async function waitBlocked(pid: () => number, done: () => boolean): Promise<void> {
  await withSql(async (watch) => {
    for (let i = 0; i < 200 && !done(); i += 1) {
      const [w] = await watch<{ blocked: boolean }[]>`select exists (select 1 from pg_locks
        where pid = ${pid()} and not granted) as blocked`;
      if (pid() > 0 && w?.blocked) return;
      await new Promise((r) => setTimeout(r, 25));
    }
  });
}

/** A committed message-less chat and contact for the phone; answers the contact id. */
export async function chatOf(sql: Sql, phone: string): Promise<string> {
  await sql`select public.crm_contact_chat_ensure(${phone}, null)`;
  const [i] = await sql<{ id: string }[]>`select contact_id as id from public.contact_identities
    where channel = 'whatsapp' and external_id = ${phone}`;
  if (!i) throw new Error('no contact written');
  return i.id;
}

/** Removes the phone's messages, summary, chat, identity and contact. */
export async function dropChat(sql: Sql, phone: string): Promise<void> {
  await sql`delete from public.messages where phone_e164 = ${phone}`;
  await sql`delete from public.thread_summaries where phone_e164 = ${phone}`;
  const ids = await sql<{ id: string }[]>`select contact_id as id from public.contact_identities
    where channel = 'whatsapp' and external_id = ${phone}`;
  await sql`delete from public.conversations where channel = 'whatsapp' and external_id = ${phone}`;
  await sql`delete from public.contact_identities
    where channel = 'whatsapp' and external_id = ${phone}`;
  await sql`delete from public.contacts where id = any(${ids.map((i) => i.id)}::uuid[])`;
}

/** Runs `work` in a second session's transaction and exposes its backend pid and progress. */
export function secondSession(work: (tx: Tx) => Promise<void>) {
  const state = { pid: 0, done: false };
  const run = withSql((other) =>
    other.begin(async (tx) => {
      const [me] = await tx<{ pid: number }[]>`select pg_backend_pid() as pid`;
      state.pid = me?.pid ?? 0;
      await work(tx);
      state.done = true;
    }),
  );
  const blocked = () =>
    waitBlocked(
      () => state.pid,
      () => state.done,
    );
  return { run, blocked };
}

type Write = (tx: Tx) => Promise<void>;
/** What the second write came to: 'ok', or what the database refused it with. */
type Outcome = 'ok' | { code: string | undefined; text: string | undefined };

/** `held` runs and keeps its transaction open until `second` waits on it (or has finished). */
export async function race(sql: Sql, held: Write, second: Write): Promise<Outcome> {
  const [taken, release] = [gate(), gate()];
  const first = sql.begin(async (tx) => {
    await held(tx);
    taken.open();
    await release.wait;
  });
  await Promise.race([taken.wait, first]);
  const other = secondSession(second);
  const refused = (e: unknown) => ({ code: errorCode(e), text: errorMessage(e) });
  const outcome = other.run.then(() => 'ok' as const, refused);
  await other.blocked();
  release.open();
  await first;
  return outcome;
}
