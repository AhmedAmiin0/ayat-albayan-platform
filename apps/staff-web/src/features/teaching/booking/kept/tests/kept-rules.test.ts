import { describe, expect, it } from 'vitest';
import { emptyDraft, type BookingDraft } from '@/features/teaching/booking/draft/draft';
import { addGuest, dropStudent } from '@/features/teaching/booking/draft/draft.families';
import { kindPatch } from '@/features/teaching/booking/draft/draft.kind';
import { keptDraftSchema } from '@/features/teaching/booking/kept/kept-draft.schemas';
import { isUnfinished, keptKey } from '@/features/teaching/booking/kept/kept-rules';

describe('keptKey', () => {
  it('gives each entry of /admin/book its own draft', () => {
    const keys = [
      keptKey({}),
      keptKey({ studentId: 's-1' }),
      keptKey({ studentId: 's-1', kind: 'makeup', missedLessonId: 'l-9' }),
      keptKey({ leadId: 'lead-1', pkg: 'trial' }),
      keptKey({ leadId: 'lead-1', pkg: '8' }),
      keptKey({ teacherId: 't-1', startsAt: '2026-10-04T14:00:00.000Z' }),
    ];
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('is the same for the same search, whatever the name or phone typed', () => {
    expect(keptKey({ leadId: 'lead-1', name: 'a', phone: '+1' })).toBe(
      keptKey({ leadId: 'lead-1' }),
    );
  });
});

describe('isUnfinished', () => {
  const fresh = emptyDraft({ kind: 'trial' });

  it('is false while the wizard shows what it opened with', () => {
    expect(isUnfinished(fresh, { draft: fresh, step: 'students', booked: false })).toBe(false);
  });

  it('ignores the request id and the key order of a draft read back from storage', () => {
    const { kind, ...rest } = fresh;
    const readBack = { ...rest, kind, requestId: 'other' };
    expect(isUnfinished(fresh, { draft: readBack, step: 'students', booked: false })).toBe(false);
  });

  it('is true once a field or the step moved', () => {
    const typed = { ...fresh, meetingLink: 'https://meet.example/x' };
    expect(isUnfinished(fresh, { draft: typed, step: 'students', booked: false })).toBe(true);
    expect(isUnfinished(fresh, { draft: fresh, step: 'teacher', booked: false })).toBe(true);
  });

  it('is false once booked', () => {
    expect(isUnfinished(fresh, { draft: fresh, step: 'review', booked: true })).toBe(false);
  });
});

describe('isUnfinished: a draft back where it started (R-SCH-06)', () => {
  const fresh: BookingDraft = {
    ...emptyDraft(),
    students: [{ id: 's-1', name: 'سهيلة', code: null }],
  };
  const unfinished = (draft: BookingDraft) =>
    isUnfinished(fresh, { draft, step: 'students', booked: false });
  const ROW = {
    id: 's-2',
    name: 'ريم',
    code: null,
    guardian_name: 'أم ريم',
    guardian_phone: '+201001234567',
  };

  it('is false after switching the booking type and back', () => {
    const trial = { ...fresh, ...kindPatch(fresh, 'trial') };
    expect(unfinished({ ...trial, ...kindPatch(trial, 'package') })).toBe(false);
  });

  it('is false after adding a student of another family and removing them', () => {
    const added = { ...fresh, ...addGuest(fresh, ROW) };
    expect(unfinished(added)).toBe(true);
    expect(unfinished({ ...added, ...dropStudent(added, ROW.id) })).toBe(false);
  });

  it('is false for a fresh draft read back from storage', () => {
    const stored = keptDraftSchema.parse(
      JSON.parse(JSON.stringify({ draft: fresh, step: 'students' })),
    );
    expect(unfinished(stored.draft)).toBe(false);
  });
});
