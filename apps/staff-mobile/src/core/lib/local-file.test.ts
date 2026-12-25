import { readLocalFile } from './local-file';

const answer = (response: Response) => jest.spyOn(globalThis, 'fetch').mockResolvedValue(response);
afterEach(() => jest.restoreAllMocks());

test('gives the bytes of the cached copy', async () => {
  const read = answer(new Response('%PDF-'));
  const bytes = await readLocalFile('file:///cache/slip.pdf');
  expect(new TextDecoder().decode(bytes)).toBe('%PDF-');
  expect(read).toHaveBeenCalledWith('file:///cache/slip.pdf');
});

test('a copy that is gone rejects: its 404 text is never the file', async () => {
  answer(new Response('File not found', { status: 404 }));
  await expect(readLocalFile('file:///cache/slip.pdf')).rejects.toThrow('404');
});
