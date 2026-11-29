import { storageKeyOf } from '@ab/shared';
import { extFor, uploadName } from './storage.paths';

/** Deterministic, so saving the same chat message twice (a retry) lands on the same object. */
export function chatName(messageId: string, mime: string): string {
  return `wa-${messageId}.${extFor(mime)}`;
}

/** wa-media/{message_id}.{ext}: the cache of one inbound message's file. */
export function waMediaPath(input: { messageId: string; mime: string }): string {
  return `${input.messageId}.${extFor(input.mime)}`;
}

/** wa-media/pdf/{message_id}/{page}.jpg: one rendered page of a chat PDF; a rerender overwrites. */
export function pdfPagePath(input: { messageId: string; page: number }): string {
  return `pdf/${input.messageId}/${input.page}.jpg`;
}

/** wa-media/out/{actor}/{client_request_id}/{uuid}.{ext}: a file staff send from the chat. */
export function chatOutPath(input: { actorId: string; requestId: string; mime: string }): string {
  return `out/${input.actorId}/${input.requestId}/${uploadName(input.mime)}`;
}

/** wa-media/out/{actor}/{client_request_id}/fwd-{message_id}.{ext}: our copy, one per forward. */
export function forwardOutPath(input: {
  actorId: string;
  requestId: string;
  messageId: string;
  mime: string;
}): string {
  return `out/${input.actorId}/${input.requestId}/fwd-${input.messageId}.${extFor(input.mime)}`;
}

/** Was `path` signed for this actor and request? Exactly out/{actor}/{request}/{file}. */
export function isChatOutPathOf(
  path: string,
  owner: { actorId: string; requestId: string },
): boolean {
  const parts = storageKeyOf(path).split('/');
  const [out, actor, request, file] = parts;
  const ownFolder = out === 'out' && actor === owner.actorId && request === owner.requestId;
  return parts.length === 4 && ownFolder && isFileName(file);
}

const isFileName = (file: string | undefined): boolean =>
  file !== undefined && file.length > 0 && file !== '..' && file !== '.';

/** A file staff sent from the chat (wa-media out/…, any store), never an inbound cache. */
export function isSentFilePath(path: string | null | undefined): boolean {
  const key = storageKeyOf(path ?? '');
  return key.startsWith('out/') && !key.split('/').includes('..');
}

/** The recorded m4a kept beside a voice note's ogg: the fallback if the ogg is refused. */
export const voiceM4aPath = (oggPath: string): string =>
  `${oggPath.slice(0, oggPath.lastIndexOf('/'))}/voice.m4a`;
