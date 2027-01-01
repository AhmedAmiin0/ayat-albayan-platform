import type { Tx } from '../../../core/rls';
import type { ChangedName } from './old-text.types';

/** Runs `work`, answers what it saw and undoes it. */
export async function undone<T>(tx: Tx, work: (sp: Tx) => Promise<T>): Promise<T> {
  const seen: T[] = [];
  const stop = new Error('undo');
  await tx
    .savepoint(async (sp) => {
      seen.push(await work(sp));
      throw stop;
    })
    .catch((e: unknown) => {
      if (e !== stop) throw e;
    });
  const [result] = seen;
  if (result === undefined) throw new Error('nothing seen');
  return result;
}

/** What `work` sees with the text of before (after keepOld) and with the one of now. */
export async function withBoth<T>(
  tx: Tx,
  name: ChangedName,
  work: (sp: Tx, fn: string) => Promise<T>,
): Promise<{ old: T; now: T }> {
  const old = await undone(tx, (sp) => work(sp, `public.old_${name}`));
  return { old, now: await undone(tx, (sp) => work(sp, `public.${name}`)) };
}
