import { chatFileProblem } from '@ab/shared';
import * as DocumentPicker from 'expo-document-picker';
import { t } from '@ab/mobile-kit';
import { ensureCameraPermission, pickReceipt } from '@/payments';
import { ChatFileError } from './send-file.send';
import type { ChatFilePick, ChatFileSource } from './send-file.types';

export {
  ChatFileError,
  fileError,
  fileRefusalCode,
  fileSendSteps,
  sendChatFile,
  useSendFile,
} from './send-file.send';
export type { ChatFilePick, ChatFileSource } from './send-file.types';

/**
 * The picked PDF's own name, made safe for the API: no path separators or control characters,
 * at most 200 characters.
 */
export function pdfName(name: string | undefined): string {
  const clean = (name ?? '')
    .replace(/[/\\\p{Cc}]/gu, '_')
    .trim()
    .slice(0, 200)
    .trim();
  return clean || 'file.pdf';
}

/** A picked file's cached copy (copyToCacheDirectory) read through fetch: no file-system module. */
export const readPickedBytes = async (uri: string): Promise<ArrayBuffer> =>
  (await fetch(uri)).arrayBuffer();

async function pickPdf(maxBytes: number): Promise<ChatFilePick | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: 'application/pdf',
    copyToCacheDirectory: true,
  });
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return null;
  // Refused before the read: a 100 MB scan would otherwise sit in memory only to be refused.
  const early =
    asset.size === undefined
      ? null
      : chatFileProblem({ mime: asset.mimeType ?? 'application/pdf', size: asset.size, maxBytes });
  if (early) throw new ChatFileError(early);
  const bytes = await readPickedBytes(asset.uri);
  return {
    mime: asset.mimeType ?? 'application/pdf',
    bytes,
    size: bytes.byteLength,
    filename: pdfName(asset.name),
  };
}

/**
 * A photo from the gallery or the camera (compressed JPEG, no EXIF, as a receipt; the camera asks
 * its permission first) or a PDF; null when cancelled. A PDF over maxBytes throws before it
 * is read.
 */
export async function pickChatFile(
  source: ChatFileSource,
  maxBytes: number,
): Promise<ChatFilePick | null> {
  if (source === 'pdf') return pickPdf(maxBytes);
  // The chat's own reason first (not the receipt's); pickReceipt then finds the camera allowed.
  const copy = { rationale: t.inbox.composer.cameraRationale, confirm: t.inbox.composer.takePhoto };
  if (source === 'camera' && !(await ensureCameraPermission(copy))) return null;
  const photo = await pickReceipt(source === 'camera' ? 'camera' : 'library');
  if (!photo) return null;
  const ext = photo.mime === 'image/png' ? 'png' : 'jpg';
  return { mime: photo.mime, bytes: photo.bytes, size: photo.size, filename: `photo.${ext}` };
}
