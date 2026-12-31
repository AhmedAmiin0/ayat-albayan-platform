import { QueryClient } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import {
  chatError,
  lessonUrl,
  meetingError,
  NoWayIn,
  resourceUrl,
} from '@/features/children/FamilyChat/family-chat.helpers';
import {
  LESSON,
  MEET,
  RESOURCE,
  RESOURCES_PATH,
  STUDENT,
  TARGET_PATH,
  target,
} from './family-chat.fixtures';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const CLOCK = { cycle: '12', locale: 'ar' } as const;
const ZONED = { ...CLOCK, tz: 'Asia/Riyadh' } as const;
const item = (url: string | null) => ({
  ...{ id: RESOURCE, lesson_id: LESSON, kind: 'file', title: 'ورد', url, mime: null },
  ...{ size_bytes: null, duration_ms: null, created_at: '2026-12-17T16:00:00.000Z' },
});
const answer = (answers: Record<string, unknown>) =>
  mockApi.onRead(async ({ path }) => answers[path]);
const ref = { studentId: STUDENT, lessonId: LESSON, resourceId: RESOURCE };

afterEach(() => mockApi.reset());

describe('lessonUrl: the lesson’s way in from its join target', () => {
  it('the target’s link while it has one', async () => {
    answer({ [TARGET_PATH]: target() });
    await expect(lessonUrl(new QueryClient(), LESSON)).resolves.toBe(MEET);
  });

  it('no link: NoWayIn carrying the target, so its line can say why', async () => {
    answer({ [TARGET_PATH]: target({ state: 'ended', url: null }) });
    const failed = await lessonUrl(new QueryClient(), LESSON).then(
      () => null,
      (e: unknown) => (e instanceof NoWayIn ? e : null),
    );
    expect(failed?.target.state).toBe('ended');
    expect(chatError({ lesson: failed, resource: null }, CLOCK)).toBe(t.portal.closed);
  });
});

describe('resourceUrl: a resource card’s signed link (docs/72 Part 7 item 6)', () => {
  it('the link of the card’s resource from its lesson’s list', async () => {
    answer({ [RESOURCES_PATH]: { items: [item('https://files.example.org/a')] } });
    await expect(resourceUrl(new QueryClient(), ref)).resolves.toBe('https://files.example.org/a');
  });

  it('a resource taken down: refused', async () => {
    answer({ [RESOURCES_PATH]: { items: [] } });
    await expect(resourceUrl(new QueryClient(), ref)).rejects.toThrow('resource_gone');
  });
});

describe('meetingError: a refused meeting in a meeting’s words, never the lesson’s', () => {
  const R = t.meetings.internal.refusal;
  it.each([
    ['join_not_open_yet', R.notOpen],
    ['join_closed', R.closed],
    ['forbidden', R.forbidden],
    ['meeting_ended', t.classroom.error.meeting_ended],
  ])('%s', (code, words) => {
    expect(meetingError(new ApiError(410, { code }), ZONED)).toBe(words);
  });

  it('not open yet names when it opens, on the chat’s clock', () => {
    const body = { code: 'join_not_open_yet', opens_at: '2026-12-18T11:30:00.000Z' };
    const line = meetingError(new ApiError(403, body), ZONED);
    expect(line).toBe(R.notOpenAt.replace('{when}', 'الجمعة 18 ديسمبر 2:30 م'));
  });

  it('none failed: nothing to say', () => {
    expect(meetingError(null, ZONED)).toBeNull();
  });
});

describe('chatError: the words for the open that failed', () => {
  it('none failed: nothing to say', () => {
    expect(chatError({ lesson: null, resource: null }, CLOCK)).toBeNull();
  });

  it('a file that could not be opened says so', () => {
    const failed = { lesson: null, resource: new Error('resource_gone') };
    expect(chatError(failed, CLOCK)).toBe(t.portal.fileFailed);
  });
});
