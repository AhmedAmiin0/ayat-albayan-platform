import { Linking } from 'react-native';
import { openFile } from '@/ui';

const openURL = jest.spyOn(Linking, 'openURL');

beforeEach(() => {
  openURL.mockReset();
  openURL.mockResolvedValue(true);
});

const open = (mime: string | null) => {
  const show = jest.fn();
  return openFile({ url: 'https://f.example/f', mime, title: 'ملف' }, show).then(() => show);
};

test.each(['image/jpeg', 'image/png', 'image/webp', 'image/gif'])(
  '%s shows in the app',
  async (m) => {
    expect(await open(m)).toHaveBeenCalledTimes(1);
    expect(openURL).not.toHaveBeenCalled();
  },
);

test.each([null, 'application/pdf', 'audio/mp4', 'image/heic', 'video/mp4', ''])(
  '%s goes to the phone’s own app',
  async (mime) => {
    expect(await open(mime)).not.toHaveBeenCalled();
    expect(openURL).toHaveBeenCalledWith('https://f.example/f');
  },
);

test('a picture goes to the viewer and never to another app', async () => {
  const show = jest.fn();
  await openFile({ url: 'https://f.example/p', mime: 'image/png', title: 'الواجب' }, show);
  expect(show).toHaveBeenCalledWith({ uri: 'https://f.example/p', label: 'الواجب' });
  expect(openURL).not.toHaveBeenCalled();
});

test('a PDF or any other file opens in the phone’s own app', async () => {
  const show = jest.fn();
  await openFile({ url: 'https://f.example/d', mime: 'application/pdf', title: 'ورقة' }, show);
  expect(openURL).toHaveBeenCalledWith('https://f.example/d');
  expect(show).not.toHaveBeenCalled();
});

test('a link the phone cannot open rejects, so the caller can say so', async () => {
  openURL.mockRejectedValueOnce(new Error('no app'));
  await expect(openFile({ url: 'x:y', mime: null, title: 'رابط' }, jest.fn())).rejects.toThrow();
});
