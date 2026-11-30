import { describe, expect, it } from 'vitest';
import { answeringCall } from '../../../../core/http/testing/answering-call';
import { portalAssetsApi } from '..';

const link = { url: 'u', expires_at: 'x' };
const lesson = {
  lesson_id: 'L',
  lesson_starts_at: 'a',
  lesson_ends_at: 'b',
  teacher: null,
  report_id: null,
  recordings: [],
  files: [],
};

describe('portalAssetsApi (R-PRT)', () => {
  it('posts for a lesson file link with no body', async () => {
    const api = answeringCall(link);
    await portalAssetsApi(api.call).lessonFileUrl({ studentId: 'S', fileId: 'F' });
    const path = '/portal/students/S/lesson-files/F/url';
    expect(api.writes()).toEqual([{ method: 'POST', path }]);
  });

  it('asks for a saving link under the file’s name («تنزيل»)', async () => {
    const api = answeringCall(link);
    const download = 'ورقة 1.png';
    await portalAssetsApi(api.call).lessonFileUrl({
      studentId: 'S',
      fileId: 'F',
      download,
    });
    const path = `/portal/students/S/lesson-files/F/url?download=${encodeURIComponent(download)}`;
    expect(api.writes()).toEqual([{ method: 'POST', path }]);
  });

  it('reads the recordings and the lesson page under their path keys', async () => {
    const api = answeringCall({ items: [] });
    const recordings = portalAssetsApi(api.call).portalRecordingsQuery('S');
    expect(recordings.queryKey).toEqual(['portal', 'students', 'S', 'recordings']);
    expect(recordings.refetchOnWindowFocus).toBe(true);
    await recordings.queryFn();
    api.answer('GET', '/portal/students/S/lessons/L/files', lesson);
    const page = portalAssetsApi(api.call).portalLessonAssetsQuery({
      studentId: 'S',
      lessonId: 'L',
    });
    await expect(page.queryFn()).resolves.toEqual(lesson);
    expect(api.reads().map((r) => r.path)).toEqual([
      '/portal/students/S/recordings',
      '/portal/students/S/lessons/L/files',
    ]);
  });

  it('throws bad_response on a link without its expiry', async () => {
    const api = answeringCall({ url: 'u' });
    const failure = await portalAssetsApi(api.call)
      .lessonFileUrl({ studentId: 'S', fileId: 'F' })
      .catch((e: unknown) => e);
    const path = '/portal/students/S/lesson-files/F/url';
    expect(failure).toMatchObject({ body: { code: 'bad_response', path } });
  });
});
