import { bySend, mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen } from '@testing-library/react-native';
import * as ImagePicker from 'expo-image-picker';
import { ApiError, t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { teacherPhotos } from '@/account/staff-photo/staff-photo-api';
import { StaffPhotoControl } from '@/account/staff-photo/StaffPhotoControl/StaffPhotoControl';

const mockApiSend = jest.fn();
const mockApi = mockCall();
mockApi.onWrite(bySend((...mockArgs: unknown[]) => mockApiSend(...mockArgs)));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-image-picker', () => ({
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
}));
const mockUpload = jest.fn(async (path: string) => ({ data: { path }, error: null }));
jest.mock('@ab/mobile-kit/lib/http/supabase', () => ({
  supabase: { storage: { from: () => ({ uploadToSignedUrl: mockUpload }) } },
}));

const send = mockApiSend;
const s = t.staffPhoto;
const ID = '00000000-0000-4000-8000-0000000000a1';
const base = `/teachers/${ID}/avatar`;
const signed = {
  bucket: 'avatars',
  path: 'teachers/t1/avatar-1.jpg',
  token: 'tok',
  signed_url: 'http://x',
};
const asset = {
  uri: 'file:///cache/t1.jpg',
  width: 600,
  height: 600,
  base64: 'aGVsbG8=',
  mimeType: 'image/jpeg',
};
const KEY = ['teachers'];

const show = (photo: string | null) =>
  renderWithQuery(
    <StaffPhotoControl
      name="هدى سالم"
      id={ID}
      calls={teacherPhotos}
      photo={photo}
      invalidate={[KEY]}
    />,
  );

beforeEach(() => {
  jest.clearAllMocks();
  jest
    .mocked(ImagePicker.launchImageLibraryAsync)
    .mockResolvedValue({ canceled: false, assets: [asset] });
});

test('«تغيير الصورة»: the square-crop gallery, then upload-url → the signed upload → PUT, the photo shown', async () => {
  send.mockResolvedValueOnce(signed).mockResolvedValueOnce({ avatar_url: 'https://cdn/t1.jpg' });
  const { client } = await show(null);
  const invalidate = jest.spyOn(client, 'invalidateQueries');
  await fireEvent.press(screen.getByRole('button', { name: s.change }));
  expect(await screen.findByText(s.saved)).toBeTruthy();
  expect(ImagePicker.launchImageLibraryAsync).toHaveBeenCalledWith(
    expect.objectContaining({ allowsEditing: true, aspect: [1, 1] }),
  );
  expect(send.mock.calls).toEqual([
    ['POST', `${base}/upload-url`, { mime: 'image/jpeg', size: 5 }],
    ['PUT', base, { path: signed.path }],
  ]);
  expect(mockUpload).toHaveBeenCalledWith(signed.path, 'tok', expect.any(ArrayBuffer), {
    contentType: 'image/jpeg',
  });
  expect(invalidate).toHaveBeenCalledWith({ queryKey: KEY });
  expect(screen.getByTestId('avatar-photo', { includeHiddenElements: true }).props.source).toEqual({
    uri: 'https://cdn/t1.jpg',
  });
});

test('«حذف الصورة» asks first; cancel sends nothing, confirm DELETEs and shows the initials', async () => {
  send.mockResolvedValueOnce({ avatar_url: null });
  await show('https://cdn/t1.jpg');
  await fireEvent.press(screen.getByRole('button', { name: s.remove }));
  expect(screen.getByText(s.confirmRemove.replace('{name}', 'هدى سالم'))).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: t.common.cancel }));
  expect(send).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: s.remove }));
  await fireEvent.press(screen.getByRole('button', { name: s.remove }));
  expect(await screen.findByText(s.removed)).toBeTruthy();
  expect(send).toHaveBeenCalledWith('DELETE', base);
  expect(screen.getByTestId('avatar-initials', { includeHiddenElements: true })).toBeTruthy();
  expect(screen.queryByRole('button', { name: s.remove })).toBeNull();
});

test('no photo: no «حذف الصورة»; a student or guardian login reads its own error', async () => {
  send.mockRejectedValueOnce(new ApiError(422, { code: 'avatar_not_staff' }));
  await show(null);
  expect(screen.queryByRole('button', { name: s.remove })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: s.change }));
  expect(await screen.findByText(s.errors.avatar_not_staff)).toBeTruthy();
});

test('an account code reads its own message; an unknown code reads the generic one', async () => {
  send
    .mockRejectedValueOnce(new ApiError(400, { code: 'avatar_too_large' }))
    .mockRejectedValueOnce(new ApiError(400, { code: 'something_else' }));
  await show(null);
  await fireEvent.press(screen.getByRole('button', { name: s.change }));
  expect(await screen.findByText(t.account.errors.avatar_too_large)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: s.change }));
  expect(await screen.findByText(s.errors.generic)).toBeTruthy();
});

test('a cancelled pick sends nothing', async () => {
  jest
    .mocked(ImagePicker.launchImageLibraryAsync)
    .mockResolvedValue({ canceled: true, assets: null });
  await show(null);
  await fireEvent.press(screen.getByRole('button', { name: s.change }));
  expect(send).not.toHaveBeenCalled();
});
