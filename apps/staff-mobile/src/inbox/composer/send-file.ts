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

type PdfAsset = Pick<DocumentPicker.DocumentPickerAsset, 'size' | 'mimeType'>;

const PDF = 'application/pdf';

/** Refused before the read: a 100 MB scan would otherwise sit in memory only to be refused. */
const earlyProblem = (asset: PdfAsset, maxBytes: number) =>
  asset.size === undefined
    ? null
    : chatFileProblem({ mime: asset.mimeType ?? PDF, size: asset.size, maxBytes });

async function pickPdf(maxBytes: number): Promise<ChatFilePick | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: 'application/pdf',
    copyToCacheDirectory: true,
  });
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return null;
  const early = earlyProblem(asset, maxBytes);
  if (early) throw new ChatFileError(early);
  // The cached copy (copyToCacheDirectory) read through fetch: no file-system module in the APK.
  const bytes = await (await fetch(asset.uri)).arrayBuffer();
  return {
    mime: asset.mimeType ?? PDF,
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
  if (await cameraRefused(source)) return null;
  const photo = await pickReceipt(source === 'camera' ? 'camera' : 'library');
  return photo ? photoPick(photo) : null;
}

/** The chat's own reason first (not the receipt's); pickReceipt then finds the camera allowed. */
async function cameraRefused(source: ChatFileSource): Promise<boolean> {
  if (source !== 'camera') return false;
  const copy = { rationale: t.inbox.composer.cameraRationale, confirm: t.inbox.composer.takePhoto };
  return !(await ensureCameraPermission(copy));
}

type Photo = NonNullable<Awaited<ReturnType<typeof pickReceipt>>>;

const photoPick = (photo: Photo): ChatFilePick => {
  const ext = photo.mime === 'image/png' ? 'png' : 'jpg';
  return { mime: photo.mime, bytes: photo.bytes, size: photo.size, filename: `photo.${ext}` };
};
