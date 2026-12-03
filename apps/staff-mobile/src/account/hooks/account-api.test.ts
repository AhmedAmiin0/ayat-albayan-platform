import { parseResponse } from '@ab/client-core';
import { mockCall } from '@ab/testing/mock-call';
import { profileFixture } from '@/test/account';
import { UploadError } from '@ab/client-core';
import { patchProfile, uploadAvatar } from './account-api';
import type { PickedAvatar } from '@/account/lib/avatar';

const mockApi = mockCall({ parse: parseResponse });
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
const mockUpload = jest.fn();
const mockFrom = jest.fn((bucket: string) => ({ bucket, uploadToSignedUrl: mockUpload }));
jest.mock('@ab/mobile-kit/lib/http/supabase', () => ({
  supabase: { storage: { from: (b: string) => mockFrom(b) } },
}));

const avatar: PickedAvatar = {
  uri: 'file:///cache/me.jpg',
  mime: 'image/jpeg',
  bytes: new Uint8Array([1, 2, 3]).buffer,
  size: 3,
};
const signed = {
  bucket: 'avatars',
  path: 'u1/avatar-1760000000000.jpg',
  token: 'tok',
  signed_url: 'http://x/sign?token=tok',
};

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
});

test('R-ACC-05: upload-url, the signed upload, then PUT /me/avatar with the path', async () => {
  const saved = { ...profileFixture, avatar_url: 'https://cdn/avatar.jpg' };
  mockApi.answer('POST', '/me/avatar/upload-url', signed);
  mockApi.answer('PUT', '/me/avatar', saved);
  mockUpload.mockResolvedValue({ data: { path: signed.path }, error: null });
  await expect(uploadAvatar(avatar)).resolves.toEqual(saved);
  expect(mockApi.writes()[0]).toEqual({
    method: 'POST',
    path: '/me/avatar/upload-url',
    body: { mime: 'image/jpeg', size: 3 },
  });
  expect(mockFrom).toHaveBeenCalledWith('avatars');
  expect(mockUpload).toHaveBeenCalledWith(signed.path, 'tok', avatar.bytes, {
    contentType: 'image/jpeg',
  });
  expect(mockApi.writes()[1]).toEqual({
    method: 'PUT',
    path: '/me/avatar',
    body: { path: signed.path },
  });
});

test('Storage refusing the file stops before PUT /me/avatar', async () => {
  mockApi.answer('POST', '/me/avatar/upload-url', signed);
  mockUpload.mockResolvedValue({ data: null, error: { message: 'too big' } });
  await expect(uploadAvatar(avatar)).rejects.toBeInstanceOf(UploadError);
  expect(mockApi.writes()).toHaveLength(1);
});

test('a profile answer with an unknown base role is refused as bad_response', async () => {
  mockApi.answer('PATCH', '/me/profile', {
    ...profileFixture,
    role: { ...profileFixture.role, base: 'owner' },
  });
  await expect(patchProfile({ full_name: 'Huda Salem' })).rejects.toMatchObject({
    body: { code: 'bad_response', path: '/me/profile' },
  });
  expect(mockApi.writes()).toEqual([
    { method: 'PATCH', path: '/me/profile', body: { full_name: 'Huda Salem' } },
  ]);
});
