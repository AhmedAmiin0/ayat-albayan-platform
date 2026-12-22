import { CRM_IMPORT_MAX_BYTES } from '@ab/shared';
import * as DocumentPicker from 'expo-document-picker';
import { readPickedBytes } from '@/inbox/composer/send-file';
import { toBase64 } from './base64';
import type { CsvPicker } from './csv-pick.port';

// Android names a CSV several ways; the server checks the name and the bytes again.
const CSV_TYPES = ['text/csv', 'text/comma-separated-values', 'application/vnd.ms-excel', 'text/*'];

/** expo-document-picker (already in the build): the cached copy's bytes, as base64. */
export const expoCsvPicker: CsvPicker = {
  pick: async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: CSV_TYPES,
      copyToCacheDirectory: true,
    });
    const asset = result.canceled ? undefined : result.assets[0];
    if (!asset) return null;
    // A file over the limit is refused before it is read into memory (the API says file_too_large).
    const size = asset.size ?? 0;
    const base64 = size > CRM_IMPORT_MAX_BYTES ? '' : toBase64(await readPickedBytes(asset.uri));
    return { name: asset.name, size, base64 };
  },
};
