import { describe, expect, it } from 'vitest';
import {
  copyOf,
  isImported,
  isWanted,
  keptEventId,
} from '@/modules/platform/google-sync/writers/calendar/calendar-item';
import type { LessonSource } from '@/modules/platform/google-sync/sync/google-sync.source.repo';
import type { SyncItem } from '@/modules/platform/google-sync/sync/google-items.types';

const item = (over: Partial<SyncItem>): SyncItem =>
  ({ kind: 'teacher_event', google_id: null, google_parent_id: null, ...over }) as SyncItem;
const src = (managed: boolean, status: string): LessonSource =>
  ({ managed, lesson: { status } }) as LessonSource;

describe('calendar item rules (docs/24 §3)', () => {
  it('the main_event item is the main copy, every other the teacher copy', () => {
    expect(copyOf(item({ kind: 'main_event' }))).toBe('main');
    expect(copyOf(item({ kind: 'teacher_event' }))).toBe('teacher');
  });

  it('an event is wanted only for a managed lesson that still takes place', () => {
    expect(isWanted(null)).toBe(false);
    expect(isWanted(src(false, 'scheduled'))).toBe(false);
    expect(isWanted(src(true, 'scheduled'))).toBe(true);
    expect(isWanted(src(true, 'rescheduled'))).toBe(false);
  });

  it('only a known lesson the platform does not manage counts as imported', () => {
    expect(isImported(null)).toBe(false);
    expect(isImported(src(false, 'scheduled'))).toBe(true);
    expect(isImported(src(true, 'scheduled'))).toBe(false);
  });

  it('keeps the recorded event only on the same calendar', () => {
    const recorded = item({ google_id: 'E', google_parent_id: 'C' });
    expect(keptEventId(recorded, 'C')).toBe('E');
    expect(keptEventId(recorded, 'D')).toBeNull();
    expect(keptEventId(item({}), 'C')).toBeNull();
  });
});
