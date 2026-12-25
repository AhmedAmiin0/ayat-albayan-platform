import type { PickedFile } from '@ab/client-core';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { ensureCameraPermission } from '@/core/lib/receipts/camera-permission';
import type { PickOptions, PickSource } from './pick-file.types';

// Bytes are read with fetch(uri).arrayBuffer(), since the APK has no file-system module.

export const PICK_SOURCES: readonly PickSource[] = ['gallery', 'camera', 'document'];

/** The picked asset before its bytes are read. */
interface Picked {
  uri: string;
  name: string;
  mime: string;
}

type Picker = (options: PickOptions) => Promise<Picked | null>;

const IMAGE_OPTIONS: ImagePicker.ImagePickerOptions = { mediaTypes: 'images', quality: 0.8 };

/**
 * Below full quality the photo picker writes a HEIC again as JPEG, yet Android reports the
 * original's type, and the API checks the bytes against the label.
 */
const WRITTEN_AS_JPEG = ['image/heic', 'image/heif'];
const writtenMime = (mime = 'image/jpeg'): string =>
  WRITTEN_AS_JPEG.includes(mime) ? 'image/jpeg' : mime;

/** The picker's photo; a camera shot has no name of its own. */
function fromImage(result: ImagePicker.ImagePickerResult): Picked | null {
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return null;
  const mime = writtenMime(asset.mimeType);
  return { uri: asset.uri, name: asset.fileName ?? 'photo.jpg', mime };
}

function fromDocument(result: DocumentPicker.DocumentPickerResult): Picked | null {
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return null;
  return { uri: asset.uri, name: asset.name, mime: asset.mimeType ?? 'application/octet-stream' };
}

const PICKERS: Readonly<Record<PickSource, Picker>> = {
  gallery: async () => fromImage(await ImagePicker.launchImageLibraryAsync(IMAGE_OPTIONS)),
  // The camera opens only after its permission (our own reason first).
  camera: async ({ camera }) => {
    const allowed = await ensureCameraPermission(camera);
    return allowed ? fromImage(await ImagePicker.launchCameraAsync(IMAGE_OPTIONS)) : null;
  },
  document: async ({ documents }) =>
    fromDocument(
      await DocumentPicker.getDocumentAsync({ type: documents, copyToCacheDirectory: true }),
    ),
};

/** Its bytes, with the size the upload checks. */
async function withBytes(picked: Picked): Promise<PickedFile> {
  const body = await (await fetch(picked.uri)).arrayBuffer();
  return { name: picked.name, mime: picked.mime, size: body.byteLength, body };
}

/** A picked file (its bytes, name, type and size), or null when the user backed out. */
export async function pickFile(
  source: PickSource,
  options: PickOptions,
): Promise<PickedFile | null> {
  const picked = await PICKERS[source](options);
  return picked ? withBytes(picked) : null;
}
