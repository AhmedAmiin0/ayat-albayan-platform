import { describe, expect, it, vi } from 'vitest';
import {
  resourceProblem,
  ResourceUploadError,
  uploadLessonResource,
  type ResourceUploadDeps,
} from '..';

const L = '11111111-1111-4111-8111-111111111111';
const signed = { bucket: 'lesson-resources', path: `${L}/x.pdf`, token: 't', signed_url: 'u' };
const pdf = {
  name: 'ورقة الحفظ.pdf',
  mime: 'application/pdf',
  size: 1000,
  body: new Uint8Array(1),
};
const voice = { name: 'voice.m4a', mime: 'audio/mp4', size: 500, body: new Uint8Array(1) };

const deps = (error: Error | null = null) =>
  ({
    api: {
      uploadUrl: vi.fn().mockResolvedValue(signed),
      create: vi.fn().mockResolvedValue({ id: 'R' }),
    },
    upload: vi.fn().mockResolvedValue({ error }),
  }) satisfies ResourceUploadDeps;

describe('resourceProblem', () => {
  it('lets an accepted file through and names a refusal', () => {
    expect(resourceProblem({ kind: 'file', mime: 'image/png', size: 10 })).toBeNull();
    expect(resourceProblem({ kind: 'file', mime: 'video/mp4', size: 10 })).toBe('type');
    expect(resourceProblem({ kind: 'file', mime: 'image/png', size: 11 * 1024 * 1024 })).toBe(
      'too_large',
    );
    expect(resourceProblem({ kind: 'voice', mime: 'application/pdf', size: 10 })).toBe('type');
  });
});

describe('uploadLessonResource', () => {
  it('signs, uploads, then creates the file under its name', async () => {
    const d = deps();
    await uploadLessonResource(d, { lessonId: L, kind: 'file', file: pdf });
    expect(d.api.uploadUrl).toHaveBeenCalledWith({
      lessonId: L,
      file: { kind: 'file', mime: 'application/pdf', size: 1000 },
    });
    expect(d.upload).toHaveBeenCalledWith(signed, {
      body: pdf.body,
      contentType: 'application/pdf',
    });
    expect(d.api.create).toHaveBeenCalledWith({
      lessonId: L,
      body: expect.objectContaining({ kind: 'file', name: 'ورقة الحفظ.pdf', path: signed.path }),
    });
  });

  it('creates a voice note with its title and whole milliseconds', async () => {
    const d = deps();
    const input = {
      lessonId: L,
      kind: 'voice' as const,
      file: voice,
      title: 'ملاحظة',
      durationMs: 1234.6,
    };
    await uploadLessonResource(d, input);
    expect(d.api.create).toHaveBeenCalledWith({
      lessonId: L,
      body: expect.objectContaining({ kind: 'voice', title: 'ملاحظة', duration_ms: 1235 }),
    });
  });

  it('refuses a file before asking for a slot', async () => {
    const d = deps();
    const big = { ...pdf, size: 21 * 1024 * 1024 };
    const call = uploadLessonResource(d, { lessonId: L, kind: 'file', file: big });
    await expect(call).rejects.toMatchObject({ problem: 'too_large' });
    expect(d.api.uploadUrl).not.toHaveBeenCalled();
  });

  it('creates nothing when the upload failed', async () => {
    const d = deps(new Error('refused'));
    const call = uploadLessonResource(d, { lessonId: L, kind: 'file', file: pdf });
    await expect(call).rejects.toBeInstanceOf(ResourceUploadError);
    expect(d.api.create).not.toHaveBeenCalled();
  });
});
