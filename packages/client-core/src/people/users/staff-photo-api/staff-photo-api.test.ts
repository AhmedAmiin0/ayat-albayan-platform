import { describe, expect, it, vi } from 'vitest';
import { ApiError, callWith } from '../../../core/http';
import { teacherPhotoCalls, userPhotoCalls } from './staff-photo-api';

const ID = '6f1c2b8e-0d0a-4c8e-9a51-2a6b0f6d9e11';
const view = { avatar_url: 'https://cdn.test/a.webp' };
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

describe('staff photo calls', () => {
  it('asks a teacher photo upload slot and writes the stored path', async () => {
    const slot = clientAnswering(upload);
    const body = { mime: 'image/webp' as const, size: 10 };
    await expect(teacherPhotoCalls(slot.client).uploadUrl(ID, body)).resolves.toEqual(upload);
    expect(slot.request).toHaveBeenCalledWith(
      expect.objectContaining({ method: 'POST', path: `/teachers/${ID}/avatar/upload-url`, body }),
    );
    const saved = clientAnswering(view);
    await expect(teacherPhotoCalls(saved.client).set(ID, { path: upload.path })).resolves.toEqual(
      view,
    );
    expect(saved.request).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'PUT',
        path: `/teachers/${ID}/avatar`,
        body: {
          path: upload.path,
        },
      }),
    );
  });

  it('sends a staff login photo to its /users paths', async () => {
    const { client, request } = clientAnswering(view);
    const calls = userPhotoCalls(client);
    await calls.set(ID, { path: upload.path });
    await calls.remove(ID);
    expect(request.mock.calls).toEqual([
      [
        expect.objectContaining({
          method: 'PUT',
          path: `/users/${ID}/avatar`,
          body: { path: upload.path },
        }),
      ],
      [expect.objectContaining({ method: 'DELETE', path: `/users/${ID}/avatar` })],
    ]);
  });

  it('throws bad_response for a removal answer without avatar_url', async () => {
    const { client } = clientAnswering({});
    const failure = await teacherPhotoCalls(client)
      .remove(ID)
      .catch((e: unknown) => e);
    expect(failure).toBeInstanceOf(ApiError);
    expect(failure).toMatchObject({ body: { code: 'bad_response' } });
  });
});
