import { mediaBody, type GraphBody } from '@/modules/messaging/whatsapp/messages/wa-components';
import type { GraphPost, VoiceUpload } from '@/modules/messaging/whatsapp/media-upload.types';
import type { GraphConn } from './graph';
import { mediaForm, uploadMedia } from './meta-media';

// A voice note by uploaded media id (meta-media.ts). Sent by link, Kapso re-uploaded the ogg as
// «audio/ogg; codecs=opus» and Meta refused it (131053).

/** The upload's `type`: bare, never with «; codecs=opus». */
const voiceFile = (ogg: Uint8Array) => ({ bytes: ogg, mime: 'audio/ogg', filename: 'voice.ogg' });

type VoiceById = Parameters<VoiceUpload['send']>[0];

/** {type:'audio', audio:{id, voice:true}}; a reply carries the quoted wamid as context. */
export const voiceIdMessage = (input: VoiceById): GraphBody =>
  mediaBody({ to: input.to, kind: 'audio', voice: true, replyTo: input.replyTo }, { id: input.id });

/** multipart: messaging_product, type and the file part voice.ogg (audio/ogg). */
export const voiceForm = (ogg: Uint8Array): FormData => mediaForm(voiceFile(ogg));

/** The line's voice note uploader: the upload, then the send through the client's own post. */
export function graphVoice(conn: GraphConn, post: GraphPost): VoiceUpload {
  return {
    upload: (ogg) => uploadMedia(conn, voiceFile(ogg)),
    send: (input) => post(input.to, () => voiceIdMessage(input)),
  };
}
