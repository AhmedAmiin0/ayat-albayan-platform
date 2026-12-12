import { baseMime } from '@ab/shared';
import { BUCKETS, isSentFilePath } from '@/common/storage/storage.paths';
import type { DueMessage } from '@/modules/messaging/whatsapp/sender/sender.due';
import { WaError, type WaSent } from '@/modules/messaging/whatsapp/whatsapp.types';
import type { ByIdSteps, MediaAt } from './media.types';

// The rule voice notes and chat files share on a line that uploads media: upload, then send by
// the media id. Before the send nobody was messaged, so a failed upload may fall back; after it
// only a refusal may, because a timeout or an uncertain answer may have delivered the message.

/** An ogg (the API's transcode of a recorded note, or a family's own forwarded one). */
export const isVoiceOgg = (row: DueMessage): boolean =>
  baseMime(row.media_mime ?? null) === 'audio/ogg';

/** Meta (or Kapso) answered with a refusal: nothing went out, so a fallback cannot double it. */
export const refusedNow = (e: unknown): boolean =>
  e instanceof WaError && !e.info.uncertain && e.info.status >= 400 && e.info.status < 500;

/** The file's bytes from wa-media; only a path under out/ is ever read. */
export async function storedBytes(at: MediaAt): Promise<Uint8Array> {
  const sent = isSentFilePath(at.path);
  const bytes = sent ? await at.storage.download({ bucket: BUCKETS.waMedia, path: at.path }) : null;
  if (!bytes) throw new WaError(`the file ${at.path} is missing`, { code: 100, status: 0 });
  return bytes;
}

async function sendOrInstead(steps: ByIdSteps, id: string): Promise<WaSent> {
  try {
    return await steps.send(id);
  } catch (e: unknown) {
    if (!refusedNow(e)) throw e;
    return steps.instead(e);
  }
}

/** Upload, then send by id; any upload failure or a refused send → `instead`, once. */
export function byIdOr(steps: ByIdSteps): Promise<WaSent> {
  return steps.upload().then(
    (id) => sendOrInstead(steps, id),
    (e: unknown) => steps.instead(e),
  );
}
