import { describe, expect, it } from 'vitest';
import { ApiError, callWith } from '../../../../core/http';
import { answeringCall } from '../../../../core/http/testing/answering-call';
import { lessonFilesApi } from '..';

const view = {
  id: 'F',
  lesson_id: 'L',
  kind: 'homework',
  title: null,
  mime: 'image/png',
  size: 1,
  media: 'image',
  visible_to_family: false,
  created_at: '2026-11-16T17:00:00.000Z',
};
const upload = { mime: 'image/png', size: 1, kind: 'homework' } as const;
const signed = { bucket: 'b', path: 'p', token: 't', signed_url: 'https://x.test/u' };

describe('lessonFilesApi (R-REC)', () => {
  it('patches the visibility and parses the answer', async () => {
    const api = answeringCall(view);
    const out = await lessonFilesApi(api.call).setVisible({ id: 'F', visible: false });
    const path = '/lesson-files/F/visibility';
    expect(api.writes()).toEqual([{ method: 'PATCH', path, body: { visible: false } }]);
    expect(out.visible_to_family).toBe(false);
  });

  it('reads the lesson page under its own key, off the schedule key', async () => {
    const api = answeringCall({
      lesson_id: 'L',
      starts_at: 'a',
      ends_at: 'b',
      students: [],
      recordings: [],
      reports: [],
      files: [view],
    });
    const query = lessonFilesApi(api.call).lessonAssetsQuery('L');
    expect(query.queryKey).toEqual(['lesson-files', 'L']);
    await query.queryFn();
    expect(api.reads()).toEqual([{ method: 'GET', path: '/lessons/L/files' }]);
  });

  it('asks for an upload link, then registers the file under the lesson', async () => {
    const api = answeringCall(signed);
    await expect(
      lessonFilesApi(api.call).uploadUrl({ lessonId: 'L', file: upload }),
    ).resolves.toEqual(signed);
    const asked = { method: 'POST', path: '/lessons/L/files/upload-url', body: upload };
    expect(api.writes()).toEqual([asked]);
    api.answer('POST', '/lessons/L/files', view);
    const file = { ...upload, path: 'p', visible_to_family: true };
    await lessonFilesApi(api.call).register({ lessonId: 'L', file });
    expect(api.writes().at(-1)).toEqual({ method: 'POST', path: '/lessons/L/files', body: file });
  });

  it('deletes with no answer and asks for a download link with no body', async () => {
    const api = answeringCall(undefined);
    await expect(lessonFilesApi(api.call).remove('F')).resolves.toBeUndefined();
    expect(api.writes()).toEqual([{ method: 'DELETE', path: '/lesson-files/F' }]);
    api.answer('POST', '/lesson-files/F/url', { url: 'https://x.test/f', expires_at: 'x' });
    await lessonFilesApi(api.call).fileUrl('F');
    expect(api.writes().at(-1)).toEqual({ method: 'POST', path: '/lesson-files/F/url' });
  });

  it('encodes an id that holds a slash', async () => {
    const api = answeringCall(undefined);
    await lessonFilesApi(callWith({ request: api.call })).remove('a/b');
    expect(api.writes()).toEqual([{ method: 'DELETE', path: '/lesson-files/a%2Fb' }]);
  });

  it('reads a file of a kind this build does not know as teacher material', async () => {
    const api = answeringCall({ ...view, kind: 'quiz' });
    const read = await lessonFilesApi(api.call).setVisible({ id: 'F', visible: true });
    expect(read).toEqual({ ...view, kind: 'material' });
  });

  it('throws bad_response on a file without a type', async () => {
    const api = answeringCall({ ...view, mime: undefined });
    const failure = await lessonFilesApi(api.call)
      .setVisible({ id: 'F', visible: true })
      .catch((e: unknown) => e);
    expect(failure).toBeInstanceOf(ApiError);
    const path = '/lesson-files/F/visibility';
    expect(failure).toMatchObject({ body: { code: 'bad_response', path } });
  });
});
