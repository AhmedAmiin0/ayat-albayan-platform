import { readLocalFile } from './local-file';

const URI = 'file:///cache/DocumentPicker/a.pdf';
const bytes = new Uint8Array([37, 80, 68, 70]).buffer;
const fetchMock = jest.fn<Promise<unknown>, [string]>();
const realFetch = globalThis.fetch;
beforeEach(() => {
  fetchMock.mockReset();
  globalThis.fetch = fetchMock as unknown as typeof fetch;
});
afterAll(() => {
  globalThis.fetch = realFetch;
});

test('the bytes of a file on the phone', async () => {
  fetchMock.mockResolvedValueOnce({ ok: true, status: 200, arrayBuffer: async () => bytes });
  expect(await readLocalFile(URI)).toBe(bytes);
  expect(fetchMock).toHaveBeenCalledWith(URI);
});

test('a missing file rejects: its 404 text is never taken for the file', async () => {
  const text = new TextEncoder().encode('File not found').buffer;
  fetchMock.mockResolvedValueOnce({ ok: false, status: 404, arrayBuffer: async () => text });
  await expect(readLocalFile(URI)).rejects.toThrow('404');
});

test('a read that fails rejects with its own error', async () => {
  fetchMock.mockRejectedValueOnce(new Error('permission denied'));
  await expect(readLocalFile(URI)).rejects.toThrow('permission denied');
});
