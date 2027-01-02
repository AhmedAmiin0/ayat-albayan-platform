import { describe, expect, it } from 'vitest';
import { roomEventReportSchema, roomEventRoutes } from '..';

const report = {
  event: 'auto_retry',
  room: 'lesson-96d2e9ca-0000-4000-8000-000000000001',
  identity: 'teacher-a1b2c3d4e5f6',
  role: 'teacher',
  ua: 'whatsapp',
  reason: 'timeout',
};

describe('a room trace line', () => {
  it('takes the ids, the event, the browser family and a reason token', () => {
    expect(roomEventReportSchema.parse(report)).toEqual(report);
    expect(roomEventReportSchema.parse({ ...report, identity: null, reason: undefined })).toEqual({
      ...report,
      identity: null,
      reason: undefined,
    });
  });

  it.each(['wake_lock_refused', 'page_hidden'])('takes the screen-awake event %s', (event) => {
    expect(roomEventReportSchema.parse({ ...report, event }).event).toBe(event);
  });

  it.each(['camera_failed', 'microphone_failed', 'camera_lost', 'microphone_lost'])(
    'takes the device event %s with the reason alone',
    (event) => {
      const line = { ...report, event, reason: 'NotReadableError' };
      expect(roomEventReportSchema.parse(line)).toEqual(line);
      expect(roomEventReportSchema.safeParse({ ...line, device: 'Front camera' }).success).toBe(
        false,
      );
    },
  );

  it.each([
    ['an unknown event', { event: 'clicked' }],
    ['free text as a reason', { reason: 'it broke <b>badly</b>' }],
    ['a long reason', { reason: 'x'.repeat(41) }],
    ['an unknown browser', { ua: 'netscape' }],
    ['a name in place of the identity', { identity: 'أبرار' }],
    ['an extra field', { name: 'أبرار' }],
  ])('refuses %s', (_label, change) => {
    expect(roomEventReportSchema.safeParse({ ...report, ...change }).success).toBe(false);
  });

  it('is a public POST that answers nothing', () => {
    const { report: route } = roomEventRoutes;
    expect(`${route.method} ${route.path}`).toBe('POST /public/classroom/events');
    expect(route.isPublic).toBe(true);
    expect(route.response).toBe('empty');
  });
});
