import type { PickedFile } from '@ab/client-core/books';
import * as DocumentPicker from 'expo-document-picker';
import { readLocalFile } from '../../../lib/http/local-file';

const PDF = 'application/pdf';

/**
 * A PDF from the phone's files (the system picker); null when the teacher backs out. Its bytes are
 * read only once the size and type checks let the file go.
 */
export async function pickBookPdf(): Promise<PickedFile | null> {
  const result = await DocumentPicker.getDocumentAsync({ type: PDF, copyToCacheDirectory: true });
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return null;
  const arrayBuffer = () => readLocalFile(asset.uri);
  const size = asset.size ?? (await arrayBuffer()).byteLength;
  return { name: asset.name, size, type: asset.mimeType ?? '', arrayBuffer };
}
