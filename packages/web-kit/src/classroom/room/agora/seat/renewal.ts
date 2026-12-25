import type { IAgoraRTCClient } from 'agora-rtc-sdk-ng/esm';
import type { RenewalOptions } from './seat.types';
import { isRefusal } from './verdict';

/** Agora warns 30 s before the token ends: every try falls inside that. */
const RETRY_MS = 4000;
const TRIES = 6;

const wait = (ms: number): Promise<void> => new Promise((done) => void setTimeout(done, ms));

/** Gives a client its next token before the current one ends. */
export function renewTokens(client: IAgoraRTCClient, { token, refused }: RenewalOptions): void {
  const renew = async (left: number): Promise<void> => {
    try {
      await client.renewToken(await token());
    } catch (error) {
      if (isRefusal(error)) {
        refused(error);
        return;
      }
      if (left > 0) await wait(RETRY_MS).then(() => renew(left - 1));
    }
  };
  client.on('token-privilege-will-expire', () => void renew(TRIES));
}
