import { Logger } from '@nestjs/common';
import { BUCKETS, voiceM4aPath } from '@/common/storage/storage.paths';
import type { VoiceUpload } from '@/modules/messaging/whatsapp/media-upload.types';
import { byIdOr, storedBytes, type MediaAt } from '@/modules/messaging/whatsapp/sender/media';
import type { WaSent } from '@/modules/messaging/whatsapp/whatsapp.types';

// A voice note recorded in the app, on a line that uploads media (capsOf().mediaUpload: meta,
// kapso): the ogg is uploaded and sent by its media id (byIdOr). A refused upload or send
// sends the recorded m4a once instead, by link as plain audio; the row records it (WaSent.media).

const log = new Logger('VoiceDispatch');

const M4A = { media_mime: 'audio/mp4', media_name: 'voice.m4a' } as const;

/** The recorded m4a by link as plain audio (no voice flag); none kept → the ogg's own error. */
async function m4aInstead(at: MediaAt, cause: unknown): Promise<WaSent> {
  const path = voiceM4aPath(at.path);
  if (!(await at.storage.exists({ bucket: BUCKETS.waMedia, path }))) throw cause;
  log.warn(`voice note refused as ogg, sent as m4a: ${at.path} (${String(cause)})`);
  const url = await at.link(path);
  const { row } = at;
  const input = { to: row.phone_e164, kind: 'audio', url, replyTo: row.reply_to_wa_id } as const;
  const sent = await at.client.sendDocument({ ...input, voice: false });
  return { ...sent, media: { media_path: path, ...M4A } };
}

/** Upload the stored ogg, then send it by id; a failed upload or a refused send → the m4a, once. */
export function sendVoiceById(at: MediaAt, voice: VoiceUpload): Promise<WaSent> {
  const { row } = at;
  return byIdOr({
    upload: async () => voice.upload(await storedBytes(at)),
    send: (id) => voice.send({ to: row.phone_e164, id, replyTo: row.reply_to_wa_id }),
    instead: (cause) => m4aInstead(at, cause),
  });
}
