import * as DocumentPicker from 'expo-document-picker';
import { pickBookPdf } from '../book-picker.native.adapter';

jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));

const getDocument = jest.mocked(DocumentPicker.getDocumentAsync);
const bytes = new Uint8Array([37, 80, 68, 70]).buffer;
const copy = { ok: true, status: 200, arrayBuffer: async () => bytes };
const fetchMock = jest.fn(async () => copy);
const asset = {
  uri: 'file:///cache/book.pdf',
  name: 'كتابي.pdf',
  mimeType: 'application/pdf',
  size: 4,
  lastModified: 0,
};

const realFetch = globalThis.fetch;
beforeEach(() => {
  jest.clearAllMocks();
  globalThis.fetch = fetchMock as unknown as typeof fetch;
});
afterAll(() => {
  globalThis.fetch = realFetch;
});

describe('pickBookPdf: the system picker, PDFs only', () => {
  it('asks for a PDF copied to the cache', async () => {
    getDocument.mockResolvedValueOnce({ canceled: true, assets: null });
    await pickBookPdf();
    expect(getDocument).toHaveBeenCalledWith({
      type: 'application/pdf',
      copyToCacheDirectory: true,
    });
  });

  it('a back-out is null', async () => {
    getDocument.mockResolvedValueOnce({ canceled: true, assets: null });
    expect(await pickBookPdf()).toBeNull();
  });

  it('names, sizes and types the file, and reads its bytes only when asked', async () => {
    getDocument.mockResolvedValueOnce({ canceled: false, assets: [asset] });
    const file = await pickBookPdf();
    expect(file).toMatchObject({ name: 'كتابي.pdf', size: 4, type: 'application/pdf' });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(await file?.arrayBuffer()).toBe(bytes);
    expect(fetchMock).toHaveBeenCalledWith(asset.uri);
  });

  it('a copy that is gone rejects the read: the 404 text is never uploaded as the book', async () => {
    getDocument.mockResolvedValueOnce({ canceled: false, assets: [asset] });
    fetchMock.mockResolvedValueOnce({ ...copy, ok: false, status: 404 });
    const file = await pickBookPdf();
    await expect(file?.arrayBuffer()).rejects.toThrow('404');
  });

  it('a picker that gives no size has its bytes counted; no type stays empty', async () => {
    const bare = { uri: asset.uri, name: 'x.pdf', lastModified: 0 };
    getDocument.mockResolvedValueOnce({ canceled: false, assets: [bare] });
    expect(await pickBookPdf()).toMatchObject({ size: 4, type: '' });
  });
});
