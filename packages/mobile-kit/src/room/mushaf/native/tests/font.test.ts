import { loadAsync } from 'expo-font';
import { mushafFontFrom } from '../mushaf-font.native.adapter';

jest.mock('expo-font', () => ({ loadAsync: jest.fn(async () => undefined) }));

const FACE = {
  family: 'AB Mushaf',
  path: '/mushaf/abc/amiri-quran.woff2',
  ttf: '/mushaf/abc/amiri-quran.ttf',
};

test('loads the TrueType copy from the family web host under the shared family name', async () => {
  await mushafFontFrom('https://family.example.test').load(FACE);
  expect(loadAsync).toHaveBeenCalledWith({
    'AB Mushaf': 'https://family.example.test/mushaf/abc/amiri-quran.ttf',
  });
});

test('a failed download rejects, so the next open tries again', async () => {
  jest.mocked(loadAsync).mockRejectedValueOnce(new Error('offline'));
  await expect(mushafFontFrom('https://family.example.test').load(FACE)).rejects.toThrow('offline');
});
