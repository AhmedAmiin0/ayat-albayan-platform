import { describe, expect, it } from 'vitest';
import {
  eventBody,
  eventDescription,
  type EventLesson,
} from '@/modules/platform/google-sync/writers/calendar/event-format';

// A platform lesson's event keeps the stored Meet link and names our classroom first, as the
// teacher's messages do (templates.teacherBackupLink).

const MEET = 'https://meet.google.com/abc-defg-hij';
const ROOM = 'https://app.example/classroom/lesson-1';
const LESSON: EventLesson = {
  id: 'lesson-1',
  startsAt: '2026-10-25T14:00:00+00:00',
  endsAt: '2026-10-25T14:45:00+00:00',
  status: 'confirmed',
  teacherName: 'Teacher A',
  students: [{ name: 'طالب تجربة', phone: '+966500000001' }],
  link: MEET,
  classroom: ROOM,
  kind: 'package',
  byday: [6],
};

describe('a platform lesson’s calendar event', () => {
  it('the link line names the classroom with the Meet link as its backup', () => {
    const [line] = eventDescription(LESSON, 'teacher').split('\n');
    expect(line).toBe(`لينك الحلقة: ${ROOM} · الرابط الاحتياطي: ${MEET}`);
  });

  it('the event’s location stays the Meet link', () => {
    expect(eventBody(LESSON, 'main').location).toBe(MEET);
  });

  it('without a stored link: the classroom alone, also as the location', () => {
    const bare = { ...LESSON, link: null };
    expect(eventDescription(bare, 'teacher').split('\n')[0]).toBe(`لينك الحلقة: ${ROOM}`);
    expect(eventBody(bare, 'main').location).toBe(ROOM);
  });

  it('a Jitsi stored link is never written, even as the backup', () => {
    const jitsi = { ...LESSON, link: 'https://meet.jit.si/ab-room' };
    expect(eventDescription(jitsi, 'main')).not.toContain('jit.si');
    expect(eventBody(jitsi, 'main').location).toBe(ROOM);
  });

  it('a static lesson (no classroom): its own link, as before', () => {
    const fixed = { ...LESSON, classroom: null };
    expect(eventDescription(fixed, 'teacher').split('\n')[0]).toBe(`لينك الحلقة: ${MEET}`);
    expect(eventBody(fixed, 'main').location).toBe(MEET);
  });
});
