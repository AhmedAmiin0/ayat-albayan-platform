import { mushafFilesFrom } from '../mushaf-files.native.adapter';

const ORIGIN = 'https://family.example.test';
const answer = (body: unknown, status = 200) =>
  Promise.resolve({ ok: status === 200, status, json: async () => body } as Response);

afterEach(() => jest.restoreAllMocks());

test('reads a page file from the family web host, with the caller abort signal', async () => {
  const fetch = jest.spyOn(globalThis, 'fetch').mockImplementation(() => answer({ v: 1 }));
  const signal = new AbortController().signal;
  await expect(mushafFilesFrom(ORIGIN).json('/mushaf/abc/7.json', signal)).resolves.toEqual({
    v: 1,
  });
  expect(fetch).toHaveBeenCalledWith(`${ORIGIN}/mushaf/abc/7.json`, { signal });
});

test('a missing file rejects, so the page shows its retry', async () => {
  jest.spyOn(globalThis, 'fetch').mockImplementation(() => answer(null, 404));
  await expect(mushafFilesFrom(ORIGIN).json('/mushaf/abc/9.json')).rejects.toThrow('404');
});
