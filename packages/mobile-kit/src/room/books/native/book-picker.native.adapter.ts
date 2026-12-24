import type { PickedFile } from '@ab/client-core/books';
import * as DocumentPicker from 'expo-document-picker';

const PDF = 'application/pdf';

// The installed builds have no file-system module: the picked copy's bytes come from
// fetch(uri), and only once the size and type checks let the file go.
const reader = (uri: string) => async (): Promise<ArrayBuffer> => (await fetch(uri)).arrayBuffer();

/** A PDF from the phone's files (the system picker); null when the teacher backs out. */
export async function pickBookPdf(): Promise<PickedFile | null> {
  const result = await DocumentPicker.getDocumentAsync({ type: PDF, copyToCacheDirectory: true });
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return null;
  const arrayBuffer = reader(asset.uri);
  const size = asset.size ?? (await arrayBuffer()).byteLength;
  return { name: asset.name, size, type: asset.mimeType ?? '', arrayBuffer };
}
