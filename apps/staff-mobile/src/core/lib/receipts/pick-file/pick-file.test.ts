import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { ensureCameraPermission } from '@/core/lib/receipts/camera-permission';
import { pickFile } from './pick-file';

jest.mock('expo-image-picker', () => ({
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
}));
jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));
jest.mock('@/core/lib/receipts/camera-permission', () => ({ ensureCameraPermission: jest.fn() }));

const options = {
  documents: ['application/pdf', 'image/*'],
  camera: { rationale: 'why the camera', confirm: 'take a photo' },
};

const library = jest.mocked(ImagePicker.launchImageLibraryAsync);
const camera = jest.mocked(ImagePicker.launchCameraAsync);
const documents = jest.mocked(DocumentPicker.getDocumentAsync);
const allowed = jest.mocked(ensureCameraPermission);
const photo = { uri: 'file:///cache/p.jpg', width: 9, height: 9, mimeType: 'image/jpeg' };
const pdf = {
  uri: 'file:///cache/w.pdf',
  name: 'ورقة الواجب.pdf',
  mimeType: 'application/pdf',
  lastModified: 0,
};

const realFetch = globalThis.fetch;
const copy = { ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(7) };
const fetchMock = jest.fn(async () => copy);
beforeEach(() => {
  jest.clearAllMocks();
  globalThis.fetch = fetchMock as unknown as typeof fetch;
});
afterAll(() => {
  globalThis.fetch = realFetch;
});

test('a gallery photo: quality 0.8 images, its bytes read from the uri', async () => {
  library.mockResolvedValue({ canceled: false, assets: [{ ...photo, fileName: 'IMG_1.jpg' }] });
  const file = await pickFile('gallery', options);
  expect(library).toHaveBeenCalledWith({ mediaTypes: 'images', quality: 0.8 });
  expect(fetchMock).toHaveBeenCalledWith('file:///cache/p.jpg');
  expect(file).toMatchObject({ name: 'IMG_1.jpg', mime: 'image/jpeg', size: 7 });
});

test('the camera asks its permission with the caller’s reason; a shot without a name', async () => {
  allowed.mockResolvedValue(true);
  camera.mockResolvedValue({ canceled: false, assets: [photo] });
  const file = await pickFile('camera', options);
  expect(allowed).toHaveBeenCalledWith(options.camera);
  expect(file).toMatchObject({ name: 'photo.jpg', mime: 'image/jpeg', size: 7 });
});

test.each(['image/heic', 'image/heif'])(
  'a photo labelled %s is JPEG: the picker wrote it again and kept the old label',
  async (mimeType) => {
    library.mockResolvedValue({ canceled: false, assets: [{ ...photo, mimeType }] });
    await expect(pickFile('gallery', options)).resolves.toMatchObject({ mime: 'image/jpeg' });
  },
);

test('a photo of any other type keeps its own, for the caller to refuse', async () => {
  library.mockResolvedValue({ canceled: false, assets: [{ ...photo, mimeType: 'image/gif' }] });
  await expect(pickFile('gallery', options)).resolves.toMatchObject({ mime: 'image/gif' });
});

test('a HEIC picked as a document is the original file, so its label stands', async () => {
  const heic = { ...pdf, name: 'IMG.heic', mimeType: 'image/heic' };
  documents.mockResolvedValue({ canceled: false, assets: [heic] });
  await expect(pickFile('document', options)).resolves.toMatchObject({ mime: 'image/heic' });
});

test('a refused camera never opens', async () => {
  allowed.mockResolvedValue(false);
  await expect(pickFile('camera', options)).resolves.toBeNull();
  expect(camera).not.toHaveBeenCalled();
});

test('a document: only the caller’s types, under its own name', async () => {
  documents.mockResolvedValue({ canceled: false, assets: [pdf] });
  const file = await pickFile('document', options);
  expect(documents).toHaveBeenCalledWith({
    type: ['application/pdf', 'image/*'],
    copyToCacheDirectory: true,
  });
  expect(file).toMatchObject({ name: 'ورقة الواجب.pdf', mime: 'application/pdf', size: 7 });
});

test('backing out of a picker is null, nothing read', async () => {
  library.mockResolvedValue({ canceled: true, assets: null });
  documents.mockResolvedValue({ canceled: true, assets: null });
  await expect(pickFile('gallery', options)).resolves.toBeNull();
  await expect(pickFile('document', options)).resolves.toBeNull();
  expect(fetchMock).not.toHaveBeenCalled();
});

test('a picked file that is gone rejects: the phone’s 404 text is not the file', async () => {
  documents.mockResolvedValue({ canceled: false, assets: [pdf] });
  fetchMock.mockResolvedValueOnce({ ...copy, ok: false, status: 404 });
  await expect(pickFile('document', options)).rejects.toThrow('404');
});
