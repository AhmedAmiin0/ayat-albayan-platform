import { baseMime, waSendKind, waSendKindSchema } from '@ab/shared';
import { Logger } from '@nestjs/common';
import { posix } from 'node:path';
import type { ByIdKind, FileUpload } from '@/modules/messaging/whatsapp/media-upload.types';
import type { WaSent } from '@/modules/messaging/whatsapp/whatsapp.types';
import { byIdOr, isVoiceOgg, storedBytes } from './by-id';
import type { MediaAt } from './media.types';

// A file staff sent from the chat (body = caption). On a line that uploads media a document or an
// image goes by uploaded media id: by link, Meta fetched the signed URL after the send and failed
// some with 131053 «Media upload error». A failed upload or a refused send goes by link once.

const log = new Logger('FileDispatch');

const byIdKind = waSendKindSchema.extract(['document', 'image']);

/** A document or image whose mime is known; with none, Meta would refuse an upload of no `type`. */
const kindById = (mime: string | null | undefined) =>
  byIdKind.safeParse(mime && waSendKind(mime)).data;

/** By link (waSendKind): today's send, and the fallback of a send by id. */
async function sendByLink(at: MediaAt): Promise<WaSent> {
  const { row } = at;
  const url = await at.link(at.path);
  const kind = waSendKind(row.media_mime ?? null);
  const filename = row.media_name ?? undefined;
  const input = { to: row.phone_e164, kind, url, filename, caption: row.body };
  return at.client.sendDocument({ ...input, replyTo: row.reply_to_wa_id, voice: isVoiceOgg(row) });
}

function linkInstead(at: MediaAt, cause: unknown): Promise<WaSent> {
  log.warn(`file not sent by media id, sent by link: ${at.path} (${String(cause)})`);
  return sendByLink(at);
}

function sendById(at: MediaAt, by: { files: FileUpload; kind: ByIdKind }): Promise<WaSent> {
  const { row } = at;
  const filename = row.media_name ?? posix.basename(at.path);
  const mime = baseMime(row.media_mime ?? null);
  const file = { to: row.phone_e164, kind: by.kind, filename, caption: row.body };
  return byIdOr({
    upload: async () => by.files.upload({ bytes: await storedBytes(at), mime, filename }),
    send: (id) => by.files.send({ ...file, id, replyTo: row.reply_to_wa_id }),
    instead: (cause) => linkInstead(at, cause),
  });
}

/** A document or image by media id where the line uploads; anything else by link. */
export function sendChatFile(at: MediaAt): Promise<WaSent> {
  const kind = kindById(at.row.media_mime);
  const files = kind ? at.client.files?.() : null;
  return kind && files ? sendById(at, { files, kind }) : sendByLink(at);
}
