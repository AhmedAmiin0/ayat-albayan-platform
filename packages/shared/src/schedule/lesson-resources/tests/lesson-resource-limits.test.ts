import { describe, expect, it } from 'vitest';
import {
  LESSON_RESOURCE_MAX_BYTES,
  LESSON_RESOURCE_MIMES,
  LESSON_RESOURCE_RULES,
  lessonResourceUploadSchema,
} from '../lesson-resource-limits.schemas';

const MiB = 1024 * 1024;
const problem = (body: object): string | undefined => {
  const parsed = lessonResourceUploadSchema.safeParse(body);
  return parsed.success ? undefined : parsed.error.issues[0]?.message;
};

describe('lesson resource upload limits', () => {
  it('has a rule for every accepted type, none above the bucket cap', () => {
    expect(Object.keys(LESSON_RESOURCE_RULES).sort()).toEqual([...LESSON_RESOURCE_MIMES].sort());
    const caps = Object.values(LESSON_RESOURCE_RULES).map((r) => r.maxBytes);
    expect(Math.max(...caps)).toBe(LESSON_RESOURCE_MAX_BYTES);
  });

  it.each([
    ['file', 'application/pdf', 20 * MiB],
    ['file', 'image/webp', 10 * MiB],
    ['file', 'audio/mpeg', 1],
    ['voice', 'audio/webm', 10 * MiB],
  ] as const)('takes a %s of %s at %i bytes', (kind, mime, size) => {
    expect(problem({ kind, mime, size })).toBeUndefined();
  });

  it('refuses a picture over its own cap though under the bucket cap', () => {
    expect(problem({ kind: 'file', mime: 'image/png', size: 10 * MiB + 1 })).toBe(
      'attachment_too_large',
    );
  });

  it('refuses anything over the bucket cap and an empty file', () => {
    expect(problem({ kind: 'file', mime: 'application/pdf', size: 20 * MiB + 1 })).toBe(
      'attachment_too_large',
    );
    expect(problem({ kind: 'file', mime: 'application/pdf', size: 0 })).toBeDefined();
  });

  it('refuses a type outside the list', () => {
    expect(problem({ kind: 'file', mime: 'video/mp4', size: 10 })).toBe('attachment_type');
    expect(problem({ kind: 'file', mime: 'text/html', size: 10 })).toBe('attachment_type');
  });

  it('refuses a voice note that is not audio', () => {
    expect(problem({ kind: 'voice', mime: 'application/pdf', size: 10 })).toBe('attachment_type');
  });

  it('refuses a link at the upload route: a link has no object', () => {
    expect(problem({ kind: 'link', mime: 'application/pdf', size: 10 })).toBeDefined();
  });
});
