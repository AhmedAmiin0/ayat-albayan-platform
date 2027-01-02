import { vi } from 'vitest';
import { CalendarWriter } from '@/modules/platform/google-sync/writers/calendar/calendar.writer';
import type { EventLesson } from '@/modules/platform/google-sync/writers/calendar/event-format';
import type { GoogleAlerts } from '@/modules/platform/google-sync/google-alerts';
import { FakeGoogle } from '@/modules/platform/google-sync/http/google-client.fake';
import type { GoogleMapRepo } from '@/modules/platform/google-sync/map/google-map.repo';
import type { GoogleSyncSource, LessonSource } from '@/modules/platform/google-sync/sync/google-sync.source';
import { eventLesson, TEACHER_ID } from '@/modules/platform/google-sync/google-sync.fakes';
import type { TeacherLessonLinks } from '@/modules/teaching/lesson-links';

// Test-only: a CalendarWriter over a FakeGoogle with one mapped teacher calendar. Never Google.

export const CAL = 'teacher-cal@group.calendar.google.com';
export const JOIN_URL = 'https://api.example/join/signed';

export function setup(src: LessonSource | null) {
  const google = new FakeGoogle();
  google.calendars.set(CAL, 'آيات البيان — Teacher A');
  const source = { lesson: vi.fn().mockResolvedValue(src) };
  const map = { teacherCalendar: vi.fn().mockResolvedValue(CAL) };
  const alerts = { teacherUnmapped: vi.fn(), scriptStillRunning: vi.fn() };
  const links = { forLesson: vi.fn(async (): Promise<unknown> => ({ joinUrl: JOIN_URL })) };
  const writer = new CalendarWriter(
    source as unknown as GoogleSyncSource,
    map as unknown as GoogleMapRepo,
    alerts as unknown as GoogleAlerts,
    links as unknown as TeacherLessonLinks,
  );
  return { google, writer, map, alerts, links, source, live: { live: true as const, google } };
}

/** A platform-origin lesson by default; `{ origin: false }` = imported (managed = its teacher's owner). */
export const lessonSource = (
  over: Partial<Omit<LessonSource, 'lesson'>> = {},
  lesson: Partial<EventLesson> = {},
): LessonSource => ({
  origin: true,
  managed: true,
  teacherId: TEACHER_ID,
  ownerChangedAt: null,
  lesson: eventLesson(lesson),
  ...over,
});
