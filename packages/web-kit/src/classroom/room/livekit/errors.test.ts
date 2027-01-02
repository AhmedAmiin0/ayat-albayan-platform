import { describe, expect, it } from 'vitest';
import { ApiError } from '@ab/web-kit/lib/http/api';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { classroomErrorKey, classroomErrorText, opensAtOf, shareErrorText } from './errors';

const named = (name: string) => Object.assign(new Error(name), { name });

describe('classroom error mapping', () => {
  it.each([
    'join_closed',
    'link_expired',
    'template_not_approved',
    'lesson_on_meet',
    'forbidden',
    'too_many_requests',
  ])('%s has its own line', (code) => {
    expect(classroomErrorKey(code)).toBe(code);
    expect(classroomErrorText(new ApiError(400, { code }))).toBe(
      t.classroom.error[code as keyof typeof t.classroom.error],
    );
  });

  it('anything else reads «حصلت مشكلة»', () => {
    expect(classroomErrorKey('nope')).toBe('unknown');
    expect(classroomErrorKey(null)).toBe('unknown');
    expect(classroomErrorText(new Error('x'))).toBe(t.classroom.error.unknown);
    expect(classroomErrorText(new ApiError(500, null))).toBe(t.classroom.error.unknown);
  });

  it('words a screen that could not be shared, or is not there', () => {
    expect(shareErrorText(named('NotAllowedError'))).toBe(t.classroom.error.share_failed);
    expect(shareErrorText(named('NotFoundError'))).toBe(t.classroom.error.device_missing);
    expect(shareErrorText('weird')).toBe(t.classroom.error.share_failed);
  });

  it('reads opens_at off a 403 body', () => {
    expect(
      opensAtOf(
        new ApiError(403, { code: 'join_not_open_yet', opens_at: '2026-10-03T15:45:00.000Z' }),
      ),
    ).toBe('2026-10-03T15:45:00.000Z');
    expect(opensAtOf(new ApiError(403, null))).toBeNull();
  });
});
