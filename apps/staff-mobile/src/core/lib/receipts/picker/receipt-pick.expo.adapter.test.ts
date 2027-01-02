import * as DocumentPicker from 'expo-document-picker';
import { expoPdfPicker } from './receipt-pick.expo.adapter';

jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));
const documents = jest.mocked(DocumentPicker.getDocumentAsync);
const slip = { uri: 'file:///cache/slip.pdf', name: 'slip.pdf', lastModified: 0 };

test('one PDF as the phone tells of it, copied to where it can be read', async () => {
  const told = { ...slip, mimeType: 'application/pdf', size: 8 };
  documents.mockResolvedValue({ canceled: false, assets: [told] });
  await expect(expoPdfPicker.pick()).resolves.toEqual({
    uri: slip.uri,
    name: slip.name,
    mime: 'application/pdf',
    size: 8,
  });
  expect(documents).toHaveBeenCalledWith({ type: 'application/pdf', copyToCacheDirectory: true });
});

test('a type or a size the phone does not name stays unknown', async () => {
  documents.mockResolvedValue({ canceled: false, assets: [slip] });
  await expect(expoPdfPicker.pick()).resolves.toEqual({ uri: slip.uri, name: slip.name });
});

test('backing out gives null', async () => {
  documents.mockResolvedValue({ canceled: true, assets: null });
  await expect(expoPdfPicker.pick()).resolves.toBeNull();
});
