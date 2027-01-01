import { describe, expect, it, vi } from 'vitest';
import { ApiError, callWith } from '../../../core/http';
import { accountCalls } from './account-api';

const ID = '6f1c2b8e-0d0a-4c8e-9a51-2a6b0f6d9e11';
const profile = {
  id: ID,
  full_name: 'Teacher One',
  email: 'one@example.com',
  phone_e164: null,
  avatar_url: null,
  avatar_seed: ID,
  role: { base: 'teacher', key: 'teacher', name_ar: null, name_en: 'Teacher' },
};
const upload = {
  bucket: 'avatars',
  path: `${ID}/a.webp`,
  token: 't',
  signed_url: 'https://s.test',
};

const clientAnswering = (answer: unknown) => {
  const request = vi.fn(async () => answer);
  const client = callWith({ request });
  return { client, request };
};

describe('account calls (R-ACC-01..05)', () => {
  it('reads GET /me/profile', async () => {
    const { client, request } = clientAnswering(profile);
    await expect(accountCalls(client).profile()).resolves.toEqual(profile);
    expect(request).toHaveBeenCalledWith(expect.objectContaining({ path: '/me/profile' }));
  });

  it('sends the profile, email and avatar changes to their /me paths', async () => {
    const { client, request } = clientAnswering(profile);
    const calls = accountCalls(client);
    await calls.updateProfile({ full_name: 'Teacher One' });
    await calls.changeEmail({ email: 'two@example.com', current_password: 'x' });
    await calls.setAvatar({ path: upload.path });
    await calls.removeAvatar();
    expect(request.mock.calls).toEqual([
      [
        expect.objectContaining({
          method: 'PATCH',
          path: '/me/profile',
          body: { full_name: 'Teacher One' },
        }),
      ],
      [
        expect.objectContaining({
          method: 'PUT',
          path: '/me/email',
          body: { email: 'two@example.com', current_password: 'x' },
        }),
      ],
      [expect.objectContaining({ method: 'PUT', path: '/me/avatar', body: { path: upload.path } })],
      [expect.objectContaining({ method: 'DELETE', path: '/me/avatar' })],
    ]);
  });

  it('asks for a signed photo upload and writes the language', async () => {
    const uploads = clientAnswering(upload);
    const body = { mime: 'image/webp' as const, size: 10 };
    await expect(accountCalls(uploads.client).avatarUploadUrl(body)).resolves.toEqual(upload);
    expect(uploads.request).toHaveBeenCalledWith(
      expect.objectContaining({ method: 'POST', path: '/me/avatar/upload-url', body }),
    );
    const locale = clientAnswering({ locale: 'en' });
    await expect(accountCalls(locale.client).setLocale({ locale: 'en' })).resolves.toEqual({
      locale: 'en',
    });
    expect(locale.request).toHaveBeenCalledWith(
      expect.objectContaining({ method: 'PATCH', path: '/me/locale', body: { locale: 'en' } }),
    );
  });

  it('answers nothing to a password change', async () => {
    const { client, request } = clientAnswering(undefined);
    const body = { current_password: 'a', new_password: 'Brand-new-9' };
    await expect(accountCalls(client).changePassword(body)).resolves.toBeUndefined();
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ method: 'PUT', path: '/me/password', body }),
    );
  });

  it('opens the profile of a base role this build does not know, by its name', async () => {
    const role = { ...profile.role, base: 'owner' };
    const { client } = clientAnswering({ ...profile, role });
    const read = await accountCalls(client).profile();
    expect(read).toEqual({ ...profile, role: { ...role, base: null } });
  });

  it('throws bad_response for a profile without its role', async () => {
    const { client } = clientAnswering({ ...profile, role: undefined });
    const failure = await accountCalls(client)
      .profile()
      .catch((e: unknown) => e);
    expect(failure).toBeInstanceOf(ApiError);
    expect(failure).toMatchObject({ body: { code: 'bad_response', path: '/me/profile' } });
  });
});
