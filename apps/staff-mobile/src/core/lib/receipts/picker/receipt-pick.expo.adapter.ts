import * as DocumentPicker from 'expo-document-picker';
import type { PdfPicker } from './receipt-pick.port';

/** expo-document-picker (already in the build): a copy in the cache, which can be read. */
export const expoPdfPicker: PdfPicker = {
  pick: async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: 'application/pdf',
      copyToCacheDirectory: true,
    });
    const asset = result.canceled ? undefined : result.assets[0];
    if (!asset) return null;
    return { uri: asset.uri, name: asset.name, mime: asset.mimeType, size: asset.size };
  },
};
