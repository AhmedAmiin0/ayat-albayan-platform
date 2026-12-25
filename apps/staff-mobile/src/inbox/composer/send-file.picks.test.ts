import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { ChatFileError, pdfName, pickChatFile } from './send-file';

jest.mock('expo-image-picker', () => ({
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
}));
jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));

const library = jest.mocked(ImagePicker.launchImageLibraryAsync);
const documents = jest.mocked(DocumentPicker.getDocumentAsync);
const MB = 1024 * 1024;
const pdfAsset = {
  name: 'a/b\\خطة الحفظ.pdf',
  uri: 'file:///cache/plan.pdf',
  mimeType: 'application/pdf',
  lastModified: 0,
};

const realFetch = globalThis.fetch;
beforeEach(() => {
  jest.clearAllMocks();
});
afterEach(() => {
  globalThis.fetch = realFetch;
});

test('a photo: the gallery, compressed as a receipt, named for its type', async () => {
  library.mockResolvedValue({
    canceled: false,
    assets: [
      { uri: 'file:///p.png', width: 1, height: 1, base64: 'aGVsbG8=', mimeType: 'image/png' },
    ],
  });
  await expect(pickChatFile('image', 10 * MB)).resolves.toMatchObject({
    mime: 'image/png',
    size: 5,
    filename: 'photo.png',
  });
  expect(library).toHaveBeenCalledWith(
    expect.objectContaining({ mediaTypes: 'images', exif: false }),
  );
});

test('a PDF: the document picker, its cached copy read as bytes, a safe name', async () => {
  documents.mockResolvedValue({ canceled: false, assets: [pdfAsset] });
  const copy = { ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(7) };
  const fetchMock = jest.fn(async () => copy);
  globalThis.fetch = fetchMock as unknown as typeof fetch;
  await expect(pickChatFile('pdf', 10 * MB)).resolves.toMatchObject({
    mime: 'application/pdf',
    size: 7,
    filename: 'a_b_خطة الحفظ.pdf',
  });
  expect(documents).toHaveBeenCalledWith({ type: 'application/pdf', copyToCacheDirectory: true });
  expect(fetchMock).toHaveBeenCalledWith('file:///cache/plan.pdf');
});

test('a picked PDF that is gone rejects: the phone’s 404 text is not the file', async () => {
  documents.mockResolvedValue({ canceled: false, assets: [pdfAsset] });
  const gone = { ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(14) };
  globalThis.fetch = jest.fn(async () => gone) as unknown as typeof fetch;
  await expect(pickChatFile('pdf', 10 * MB)).rejects.toThrow('404');
});

test('a PDF over the limit is refused from its picked size, before its bytes are read', async () => {
  documents.mockResolvedValue({ canceled: false, assets: [{ ...pdfAsset, size: 80 * MB }] });
  const fetchMock = jest.fn();
  globalThis.fetch = fetchMock;
  await expect(pickChatFile('pdf', 10 * MB)).rejects.toEqual(new ChatFileError('file_too_large'));
  expect(fetchMock).not.toHaveBeenCalled();
});

test('cancelled pickers send nothing', async () => {
  documents.mockResolvedValue({ canceled: true, assets: null });
  library.mockResolvedValue({ canceled: true, assets: null });
  await expect(pickChatFile('pdf', 10 * MB)).resolves.toBeNull();
  await expect(pickChatFile('image', 10 * MB)).resolves.toBeNull();
});

test('pdfName: no separators, at most 200 characters, never empty', () => {
  expect(pdfName('  ')).toBe('file.pdf');
  expect(pdfName(undefined)).toBe('file.pdf');
  expect(pdfName('خطة\nالشهر.pdf')).toBe('خطة_الشهر.pdf');
  expect(pdfName('x'.repeat(250))).toHaveLength(200);
});
