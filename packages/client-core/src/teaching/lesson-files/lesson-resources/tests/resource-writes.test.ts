import { describe, expect, it, vi } from 'vitest';
import { linkBody, lessonResourceWrites, uploadProblem } from '../resource-writes';
import { ResourceUploadError } from '../resource-upload';

const LESSON = 'a1111111-1111-4111-8111-111111111111';
const RES = 'd1111111-1111-4111-8111-111111111111';
const ports = () => ({
  call: vi.fn().mockResolvedValue({ id: RES }),
  invalidate: vi.fn().mockResolvedValue(undefined),
  upload: vi.fn().mockResolvedValue({ error: null }),
});

describe('lessonResourceWrites', () => {
  it('a link is created on the lesson, then every list of the lesson reads again', async () => {
    const p = ports();
    const w = lessonResourceWrites(p);
    const body = { kind: 'link' as const, title: 'تلاوة', url: 'https://x.test/a' };
    await w.link.mutationFn({ lessonId: LESSON, body });
    expect(JSON.stringify(p.call.mock.calls[0])).toContain(body.url);
    await w.link.onSuccess({}, { lessonId: LESSON, body });
    expect(p.invalidate).toHaveBeenCalledWith(['lesson-resources', LESSON]);
  });

  it('a delete removes the resource by id and refreshes its lesson', async () => {
    const p = ports();
    const w = lessonResourceWrites(p);
    await w.remove.mutationFn({ id: RES, lessonId: LESSON });
    expect(JSON.stringify(p.call.mock.calls[0])).toContain(RES);
    await w.remove.onSuccess(undefined, { id: RES, lessonId: LESSON });
    expect(p.invalidate).toHaveBeenCalledWith(['lesson-resources', LESSON]);
  });

  it('a file of a refused type never reaches the slot', async () => {
    const p = ports();
    const file = {
      name: 'a.exe',
      mime: 'application/x-msdownload',
      size: 3,
      body: new Blob(['x']),
    };
    await expect(
      lessonResourceWrites(p).upload.mutationFn({ lessonId: LESSON, kind: 'file', file }),
    ).rejects.toBeInstanceOf(ResourceUploadError);
    expect(p.call).not.toHaveBeenCalled();
  });
});

describe('linkBody', () => {
  it('https with a title passes, trimmed', () => {
    expect(linkBody('تلاوة', ' https://x.test/a ')).toEqual({
      kind: 'link',
      title: 'تلاوة',
      url: 'https://x.test/a',
    });
  });

  it.each([
    ['http', 'تلاوة', 'http://x.test'],
    ['no title', '', 'https://x.test'],
    ['not a link', 'تلاوة', 'x'],
  ])('%s is refused', (_, title, url) => {
    expect(linkBody(title, url)).toBeNull();
  });
});

describe('uploadProblem', () => {
  it('a refusal keeps its reason; anything else failed', () => {
    expect(uploadProblem(new ResourceUploadError('too_large'))).toBe('too_large');
    expect(uploadProblem(new Error('x'))).toBe('failed');
  });
});
