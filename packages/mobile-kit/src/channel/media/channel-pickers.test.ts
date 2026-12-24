import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { pickChannelImage, pickChannelPdf } from './channel-pickers';

jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));
jest.mock('expo-image-picker', () => ({
  launchImageLibraryAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  requestCameraPermissionsAsync: jest.fn(async () => ({ granted: true })),
}));

const realFetch = globalThis.fetch;
const copy = { ok: true, status: 200, arrayBuffer: async () => new Uint8Array([0, 1, 2]).buffer };
const readCopy = jest.fn(async () => copy);
beforeEach(() => {
  readCopy.mockClear();
  globalThis.fetch = readCopy as unknown as typeof fetch;
});
afterAll(() => {
  globalThis.fetch = realFetch;
});

const anyFile = jest.fn();

const asset = (over: Record<string, unknown>) => ({
  uri: 'file:///a',
  width: 10,
  height: 10,
  base64: 'AAEC',
  ...over,
});

/**
 * A picked PDF as a phone gives it: a local copy's uri, never base64 (that field is web only), and
 * a size that need not match the 3 bytes the copy holds.
 */
const pdf = {
  uri: 'file:///cache/DocumentPicker/plan.pdf',
  name: 'خطة.pdf',
  mimeType: 'application/pdf',
  size: 4,
  lastModified: 0,
};

test('a PDF: the bytes of its local copy, its own name, size and type', async () => {
  jest.mocked(DocumentPicker.getDocumentAsync).mockResolvedValueOnce({
    canceled: false,
    assets: [pdf],
  });
  const file = await pickChannelPdf(anyFile);
  expect(file).toMatchObject({ name: 'خطة.pdf', size: 3, mime: 'application/pdf' });
  expect(file && [...new Uint8Array(file.bytes)]).toEqual([0, 1, 2]);
  expect(readCopy).toHaveBeenCalledWith(pdf.uri);
  const asked = { type: 'application/pdf', copyToCacheDirectory: true };
  expect(DocumentPicker.getDocumentAsync).toHaveBeenCalledWith(asked);
});

test('backing out of the PDF picker is null, nothing read', async () => {
  jest.mocked(DocumentPicker.getDocumentAsync).mockResolvedValueOnce({
    canceled: true,
    assets: null,
  });
  expect(await pickChannelPdf(anyFile)).toBeNull();
  expect(readCopy).not.toHaveBeenCalled();
});

test('a PDF whose copy cannot be read is an error, not a back-out', async () => {
  jest.mocked(DocumentPicker.getDocumentAsync).mockResolvedValueOnce({
    canceled: false,
    assets: [pdf],
  });
  readCopy.mockRejectedValueOnce(new Error('unreadable'));
  await expect(pickChannelPdf(anyFile)).rejects.toThrow('unreadable');
});

test('a PDF the screen refuses by its size is never read', async () => {
  jest.mocked(DocumentPicker.getDocumentAsync).mockResolvedValueOnce({
    canceled: false,
    assets: [{ ...pdf, size: 90_000_000 }],
  });
  const refuse = jest.fn(() => {
    throw new Error('too large');
  });
  await expect(pickChannelPdf(refuse)).rejects.toThrow('too large');
  expect(refuse).toHaveBeenCalledWith({ mime: pdf.mimeType, name: pdf.name, size: 90_000_000 });
  expect(readCopy).not.toHaveBeenCalled();
});

test.each([undefined, 0])('a size the phone does not know (%s) is not judged', async (size) => {
  jest.mocked(DocumentPicker.getDocumentAsync).mockResolvedValueOnce({
    canceled: false,
    assets: [{ ...pdf, size }],
  });
  const check = jest.fn();
  expect(await pickChannelPdf(check)).toMatchObject({ size: 3 });
  expect(check).not.toHaveBeenCalled();
});

test('a phone that names no type still gives a PDF', async () => {
  jest.mocked(DocumentPicker.getDocumentAsync).mockResolvedValueOnce({
    canceled: false,
    assets: [{ ...pdf, mimeType: undefined }],
  });
  expect(await pickChannelPdf(anyFile)).toMatchObject({ mime: 'application/pdf' });
});

test('a photo from the phone’s photos: compressed JPEG bytes, no EXIF', async () => {
  jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValueOnce({
    canceled: false,
    assets: [asset({ mimeType: 'image/heic' })],
  });
  const file = await pickChannelImage('library');
  expect(file).toMatchObject({ mime: 'image/jpeg', name: 'photo.jpg', size: 3 });
  expect(ImagePicker.launchImageLibraryAsync).toHaveBeenCalledWith(
    expect.objectContaining({ base64: true, exif: false }),
  );
});

test('the camera asks first: refused → nothing opens, null', async () => {
  jest.mocked(ImagePicker.requestCameraPermissionsAsync).mockResolvedValueOnce({
    granted: false,
  } as never);
  expect(await pickChannelImage('camera')).toBeNull();
  expect(ImagePicker.launchCameraAsync).not.toHaveBeenCalled();
  jest.mocked(ImagePicker.launchCameraAsync).mockResolvedValueOnce({
    canceled: false,
    assets: [asset({})],
  });
  expect(await pickChannelImage('camera')).toMatchObject({ mime: 'image/jpeg', size: 3 });
});
