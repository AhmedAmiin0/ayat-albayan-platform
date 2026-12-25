import { retry, toResult } from '@ab/core';
import { sleep } from '@/common/infra/cache/sleep';
import { AgoraError } from './agora-error';
import type { BanMiss } from './paced-bans.types';

/** Agora takes ten calls a second from the whole account, and other rooms make calls too. */
const AT_ONCE = 4;
const EVERY_MS = 500;

/** A second later the count of calls has started again. */
const AGAIN_MS = [1_000];
const TOO_MANY = 429;
const SERVER_ERROR = 500;

const willPass = ({ status }: AgoraError): boolean => status === TOO_MANY || status >= SERVER_ERROR;
const giveUp = (e: unknown): boolean => !(e instanceof AgoraError && willPass(e));

/** Bans every number, a few at a time: one that is refused never keeps the others in the room. */
export async function pacedBans(
  uids: readonly number[],
  ban: (uid: number) => Promise<void>,
): Promise<BanMiss[]> {
  const asked = uids.map(async (uid, i): Promise<BanMiss[]> => {
    await sleep(Math.floor(i / AT_ONCE) * EVERY_MS);
    const done = await toResult(() => retry(() => ban(uid), { delays: AGAIN_MS, sleep, giveUp }));
    return done.ok ? [] : [{ uid, error: done.error }];
  });
  return (await Promise.all(asked)).flat();
}
