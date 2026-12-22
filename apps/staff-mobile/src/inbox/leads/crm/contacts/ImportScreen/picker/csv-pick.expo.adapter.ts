import { CRM_IMPORT_MAX_BYTES } from '@ab/shared';
import * as DocumentPicker from 'expo-document-picker';
import { readPickedBytes } from '@/inbox/composer/send-file';
import { toBase64 } from './base64';
import type { CsvPicker } from './csv-pick.port';

// Android names a CSV several ways; the server checks the name and the bytes again.
const CSV_TYPES = ['text/csv', 'text/comma-separated-values', 'application/vnd.ms-excel', 'text/*'];

/** A size the picker reports as zero or over the limit is refused unread (never held in memory). */
const worthReading = (size: number | undefined): boolean =>
  size === undefined || (size > 0 && size <= CRM_IMPORT_MAX_BYTES);

/**
 * expo-document-picker (already in the build): the cached copy's bytes, as base64. A size the
 * picker does not know is the bytes' own; a file that cannot be read rejects.
 */
export const expoCsvPicker: CsvPicker = {
  pick: async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: CSV_TYPES,
      copyToCacheDirectory: true,
    });
    const asset = result.canceled ? undefined : result.assets[0];
    if (!asset) return null;
    const bytes = worthReading(asset.size) ? await readPickedBytes(asset.uri) : new ArrayBuffer(0);
    return { name: asset.name, size: asset.size ?? bytes.byteLength, base64: toBase64(bytes) };
  },
};
