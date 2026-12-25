import { RECEIPT_MIMES } from '@ab/money';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { readLocalFile } from '@ab/mobile-kit';
import { ensureCameraPermission } from './camera-permission';
import type { PickRules } from './pick-rules.types';
import type { ReceiptProblem } from './receipt-problem.schemas';

export type ReceiptSource = 'camera' | 'library' | 'pdf';
export type ReceiptMime = (typeof RECEIPT_MIMES)[number];

/** A picked photo or PDF, ready for POST /payments/receipt-upload-url and the signed upload. */
export interface Receipt {
  /** Local file, for the thumbnail. */
  uri: string;
  /** A PDF's own file name, said on its tile. */
  name?: string | undefined;
  mime: ReceiptMime;
  /** An ArrayBuffer: React Native uploads it reliably, a Blob it does not. */
  bytes: ArrayBuffer;
  size: number;
}

/**
 * Compressed (JPEG quality 0.6: a transfer slip stays readable, far under the 10 MB bucket limit),
 * no EXIF (no location on a payment record), and the bytes as base64 for the upload.
 */
const OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: 'images',
  quality: 0.6,
  base64: true,
  exif: false,
};

export function decodeBase64(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

/**
 * The picker's asset as a receipt; its own image type when the bucket takes it, else JPEG. Never
 * HEIC: the picker re-encodes (quality 0.6), so a «heic» label on a phone photo describes the
 * original, not these JPEG bytes, and the API checks the bytes against the label.
 */
export function toReceipt(asset: ImagePicker.ImagePickerAsset): Receipt | null {
  if (!asset.base64) return null;
  const bytes = decodeBase64(asset.base64);
  const mime =
    RECEIPT_MIMES.find((m) => m !== 'application/pdf' && m !== 'image/heic' && m === asset.mimeType) ?? 'image/jpeg';
  return { uri: asset.uri, mime, bytes, size: bytes.byteLength };
}

function fromImage(result: ImagePicker.ImagePickerResult): Receipt | null {
  const asset = result.canceled ? undefined : result.assets[0];
  return asset ? toReceipt(asset) : null;
}

const PDF = 'application/pdf';
/** The server reads the same first bytes; a file's name and type are not proof. */
const PDF_HEAD = '%PDF-';

const NO_RULES: PickRules = { maxBytes: Infinity, onRefused: () => undefined };

type PickedFile = DocumentPicker.DocumentPickerAsset;

/** Android may leave the type or the size out: then the bytes decide. */
const unreadProblem = (asset: PickedFile, maxBytes: number): ReceiptProblem | null => {
  if ((asset.mimeType ?? PDF) !== PDF) return 'not_pdf';
  return (asset.size ?? 0) > maxBytes ? 'too_large' : null;
};

const isPdf = (bytes: ArrayBuffer): boolean =>
  String.fromCharCode(...new Uint8Array(bytes.slice(0, PDF_HEAD.length))) === PDF_HEAD;

async function pdfOf(asset: PickedFile, maxBytes: number): Promise<Receipt | ReceiptProblem> {
  const problem = unreadProblem(asset, maxBytes);
  if (problem) return problem;
  const bytes = await readLocalFile(asset.uri);
  if (!isPdf(bytes)) return 'not_pdf';
  return { uri: asset.uri, name: asset.name, mime: PDF, bytes, size: bytes.byteLength };
}

async function fromDocument(
  result: DocumentPicker.DocumentPickerResult,
  { maxBytes, onRefused }: PickRules,
): Promise<Receipt | null> {
  const asset = result.canceled ? undefined : result.assets[0];
  const read = asset ? await pdfOf(asset, maxBytes) : null;
  if (typeof read !== 'string') return read;
  onRefused(read);
  return null;
}

const PICKERS: Readonly<Record<ReceiptSource, (rules: PickRules) => Promise<Receipt | null>>> = {
  camera: async () =>
    (await ensureCameraPermission())
      ? fromImage(await ImagePicker.launchCameraAsync(OPTIONS))
      : null,
  library: async () => fromImage(await ImagePicker.launchImageLibraryAsync(OPTIONS)),
  pdf: async (rules) =>
    fromDocument(
      await DocumentPicker.getDocumentAsync({ type: PDF, copyToCacheDirectory: true }),
      rules,
    ),
};

/** Only the camera asks a permission; null when cancelled or refused. */
export const pickReceipt = (
  source: ReceiptSource,
  rules: PickRules = NO_RULES,
): Promise<Receipt | null> => PICKERS[source](rules);
