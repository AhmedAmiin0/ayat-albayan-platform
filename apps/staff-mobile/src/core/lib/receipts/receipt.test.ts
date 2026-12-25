import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { ensureCameraPermission } from './camera-permission';
import { pickReceipt, toReceipt } from './receipt';

jest.mock('expo-image-picker', () => ({
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
}));
jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));
jest.mock('./camera-permission', () => ({ ensureCameraPermission: jest.fn() }));

const camera = jest.mocked(ImagePicker.launchCameraAsync);
const library = jest.mocked(ImagePicker.launchImageLibraryAsync);
const allowed = jest.mocked(ensureCameraPermission);
const documents = jest.mocked(DocumentPicker.getDocumentAsync);

// "hello" in base64: 5 bytes.
const asset = (over: Partial<ImagePicker.ImagePickerAsset> = {}): ImagePicker.ImagePickerAsset => ({
  uri: 'file:///cache/receipt.jpg',
  width: 1200,
  height: 1600,
  base64: 'aGVsbG8=',
  mimeType: 'image/jpeg',
  ...over,
});
const picked = (a: ImagePicker.ImagePickerAsset) => ({ canceled: false as const, assets: [a] });

const pdf = (over: Partial<DocumentPicker.DocumentPickerAsset> = {}) => ({
  canceled: false as const,
  assets: [{ uri: 'file:///cache/slip.pdf', name: 'slip.pdf', lastModified: 0, ...over }],
});
const PDF = { mimeType: 'application/pdf' };
const onRefused = jest.fn();
const rules = { maxBytes: 10, onRefused };
const fetched = jest.spyOn(globalThis, 'fetch');

beforeEach(() => jest.clearAllMocks());
afterAll(() => fetched.mockRestore());

test('toReceipt: the decoded bytes and their exact size', () => {
  const receipt = toReceipt(asset());
  expect(receipt?.size).toBe(5);
  expect(new TextDecoder().decode(receipt?.bytes)).toBe('hello');
  expect(receipt).toMatchObject({ uri: 'file:///cache/receipt.jpg', mime: 'image/jpeg' });
});

test('toReceipt: a bucket image type is kept; anything else uploads as JPEG', () => {
  expect(toReceipt(asset({ mimeType: 'image/png' }))?.mime).toBe('image/png');
  expect(toReceipt(asset({ mimeType: 'image/gif' }))?.mime).toBe('image/jpeg');
  expect(toReceipt(asset({ mimeType: 'image/heic' }))?.mime).toBe('image/jpeg');
  expect(toReceipt(asset({ mimeType: 'application/pdf' }))?.mime).toBe('image/jpeg');
  expect(toReceipt(asset({ mimeType: undefined }))?.mime).toBe('image/jpeg');
});

test('toReceipt: no bytes, no receipt', () => {
  expect(toReceipt(asset({ base64: null }))).toBeNull();
});

test('camera: compressed, base64, no EXIF, after the permission', async () => {
  allowed.mockResolvedValue(true);
  camera.mockResolvedValue(picked(asset()));
  await expect(pickReceipt('camera')).resolves.toMatchObject({ size: 5 });
  expect(camera).toHaveBeenCalledWith(
    expect.objectContaining({ mediaTypes: 'images', quality: 0.6, base64: true, exif: false }),
  );
});

test('camera refused: the camera never opens', async () => {
  allowed.mockResolvedValue(false);
  await expect(pickReceipt('camera')).resolves.toBeNull();
  expect(camera).not.toHaveBeenCalled();
});

test('gallery: no permission question; cancelled → null', async () => {
  library.mockResolvedValue(picked(asset({ uri: 'file:///cache/slip.png' })));
  await expect(pickReceipt('library')).resolves.toMatchObject({ uri: 'file:///cache/slip.png' });
  expect(allowed).not.toHaveBeenCalled();
  library.mockResolvedValue({ canceled: true, assets: null });
  await expect(pickReceipt('library')).resolves.toBeNull();
});

test('a picked PDF keeps its type, name and exact size', async () => {
  documents.mockResolvedValue(pdf({ ...PDF, size: 8 }));
  fetched.mockResolvedValue(new Response('%PDF-1.7'));
  const receipt = await pickReceipt('pdf');
  expect(documents).toHaveBeenCalledWith({ type: 'application/pdf', copyToCacheDirectory: true });
  expect(fetched).toHaveBeenCalledWith('file:///cache/slip.pdf');
  expect(receipt).toMatchObject({ mime: 'application/pdf', name: 'slip.pdf', size: 8 });
  expect(new TextDecoder().decode(receipt?.bytes)).toBe('%PDF-1.7');
  expect(allowed).not.toHaveBeenCalled();
});

test('a PDF whose type the phone does not name is still a PDF: the picker offers nothing else', async () => {
  documents.mockResolvedValue(pdf());
  fetched.mockResolvedValue(new Response('%PDF-1.7'));
  await expect(pickReceipt('pdf')).resolves.toMatchObject({ mime: 'application/pdf' });
});

test('backing out of the PDF picker gives null', async () => {
  documents.mockResolvedValue({ canceled: true, assets: null });
  await expect(pickReceipt('pdf', rules)).resolves.toBeNull();
  expect(onRefused).not.toHaveBeenCalled();
});

test('a PDF over the limit is refused before it is read', async () => {
  documents.mockResolvedValue(pdf({ ...PDF, size: 11 }));
  await expect(pickReceipt('pdf', rules)).resolves.toBeNull();
  expect(onRefused.mock.calls).toEqual([['too_large']]);
  expect(fetched).not.toHaveBeenCalled();
});

test('a PDF of exactly the limit is taken, and so is one whose size the phone does not name', async () => {
  fetched.mockImplementation(async () => new Response('%PDF-1.7xx'));
  documents.mockResolvedValue(pdf({ ...PDF, size: 10 }));
  await expect(pickReceipt('pdf', rules)).resolves.toMatchObject({ size: 10 });
  documents.mockResolvedValue(pdf(PDF));
  await expect(pickReceipt('pdf', rules)).resolves.toMatchObject({ size: 10 });
  expect(onRefused).not.toHaveBeenCalled();
});

test('a file of another type gives null and says so, unread', async () => {
  documents.mockResolvedValue(pdf({ mimeType: 'image/png' }));
  await expect(pickReceipt('pdf', rules)).resolves.toBeNull();
  expect(onRefused.mock.calls).toEqual([['not_pdf']]);
  expect(fetched).not.toHaveBeenCalled();
});

test.each(['<html>', '%PD', ''])(
  'a file only named a PDF (%j) gives null and says so',
  async (text) => {
    documents.mockResolvedValue(pdf(PDF));
    fetched.mockResolvedValue(new Response(text));
    await expect(pickReceipt('pdf', rules)).resolves.toBeNull();
    expect(onRefused.mock.calls).toEqual([['not_pdf']]);
  },
);
