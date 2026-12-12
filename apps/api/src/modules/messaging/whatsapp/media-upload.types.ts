import type { WaSendKind } from '@ab/shared';
import type { GraphBody } from './messages/wa-components';
import type { WaSent } from './whatsapp.types';

// Media sent by uploaded id (Graph lines: capsOf().mediaUpload). Meta then fetches nothing later,
// so a signed link it could not reach cannot fail the message with 131053.

/** The client's own send (allow-list first, then POST /{phone}/messages). */
export type GraphPost = (to: string, build: () => GraphBody) => Promise<WaSent>;

/** One file for POST /{phone}/media: `mime` is the bare type Meta checks the bytes against. */
export interface UploadFile {
  bytes: Uint8Array;
  mime: string;
  filename: string;
}

/** A voice note by uploaded media id. */
export interface VoiceUpload {
  /** POST /{phone}/media, type audio/ogg (bare): the media id. Nobody is messaged yet. */
  upload(ogg: Uint8Array): Promise<string>;
  send(input: { to: string; id: string; replyTo?: string | null }): Promise<WaSent>;
}

/** The kinds a chat file travels by id; audio, video and stickers keep the link. */
export type ByIdKind = Extract<WaSendKind, 'document' | 'image'>;

/** A document or image by its media id; a filename is a document's only. */
export interface FileById {
  to: string;
  id: string;
  kind: ByIdKind;
  filename?: string;
  caption?: string | null;
  replyTo?: string | null;
}

/** A chat document or image by uploaded media id. */
export interface FileUpload {
  /** POST /{phone}/media: the media id. Nobody is messaged yet. */
  upload(file: UploadFile): Promise<string>;
  send(input: FileById): Promise<WaSent>;
}
