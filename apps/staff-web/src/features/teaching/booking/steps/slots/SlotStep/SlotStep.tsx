import { lessonWhenAt } from '@ab/shared';
import { sameClockAt } from '@ab/time';
import { RequiredMark, tzCity, t, type Clock, useClock, useViewerTz } from '@ab/web-kit';
import { SlotPicker } from '@/features/teaching/schedule/reschedule/SlotPicker';
import { pickPatch, type BookingDraft } from '@/features/teaching/booking/draft/draft';
import { SeriesCheck } from '@/features/teaching/booking/steps/review/SeriesCheck';
import { CourseDaysPicker } from '@/features/teaching/booking/steps/slots/CourseDaysPicker';
import { OtherTime, OutsideNote } from '@/features/teaching/booking/steps/slots/other-time';
import { askOf, frameOf, planOfDraft, planPatch } from './package-plan';

export interface SlotStepProps {
  draft: BookingDraft;
  onChange: (patch: Partial<BookingDraft>) => void;
}

/** In the viewer's zone `clock.tz`, plus the family's wall clock `tz` when it differs. */
export function pickedText(startsAt: string, tz: string, clock: Clock & { tz: string }): string {
  const at = new Date(startsAt);
  const viewer = clock.tz;
  const mine = `${lessonWhenAt(at, clock)} ${t.schedule.viewerTime}`;
  if (sameClockAt(at, { a: tz, b: viewer })) return mine;
  const local = t.schedule.inCity.replace('{time}', lessonWhenAt(at, { ...clock, tz })).replace('{city}', tzCity(tz) ?? tz);
  return `${mine}${t.common.listSeparator}${t.booking.studentLocal.replace('{time}', local)}`;
}

/**
 * Step 4 (R-SCH-06): a package picks its first date, its days and a time per day, each read
 * against every week of the course (docs/75). A trial or a makeup is one lesson: one slot on the
 * grid, no repeat.
 */
export function SlotStep({ draft, onChange }: SlotStepProps) {
  if (!draft.teacher) return null;
  const Step = draft.kind === 'package' ? PackageTimes : OneSlot;
  return <Step draft={draft} onChange={onChange} />;
}

/** A package: its days and their times on the course days picker, then the series check. */
function PackageTimes({ draft, onChange }: SlotStepProps) {
  return (
    <div className="grid gap-5">
      <section className="grid gap-2">
        <h3 className="text-sm font-semibold">{t.courseDays.title}</h3>
        <CourseDaysPicker
          key={draft.teacher?.id}
          plan={planOfDraft(draft)}
          onPlan={(plan) => onChange(planPatch(draft, plan))}
          frame={frameOf(draft)}
          ask={askOf(draft)}
        />
      </section>
      {draft.startsAt ? <SeriesCheck draft={draft} /> : null}
    </div>
  );
}

/** A trial or a makeup: one lesson, picked on the teacher's free slots. */
function OneSlot({ draft, onChange }: SlotStepProps) {
  const clock = { ...useClock(), tz: useViewerTz() };
  const teacherId = draft.teacher?.id ?? '';
  const pick = (at: string, outsideHours: boolean) =>
    onChange({ ...pickPatch(at), outsideHours });
  return (
    <div className="grid gap-5">
      <section className="grid gap-2">
        <h3 className="text-sm font-semibold">
          {t.booking.pickTime}
          <RequiredMark />
        </h3>
        <SlotPicker
          teacherId={teacherId}
          durationMin={draft.durationMin}
          studentIds={draft.students.map((s) => s.id)}
          studentTz={draft.tz}
          value={draft.startsAt}
          onPick={(slot) => pick(slot.starts_at, false)}
          excludeLessonId={draft.trialDate?.upcomingId ?? undefined}
        />
        <OtherTime draft={draft} onPick={(slot) => pick(slot.starts_at, !slot.inside_hours)} />
      </section>
      {draft.startsAt ? (
        <>
          <section aria-label={t.booking.startsOn} className="grid gap-2">
            <h3 className="text-sm font-semibold">{t.booking.startsOn}</h3>
            <p role="status" className="rounded-md bg-sunk px-3.5 py-2.5 text-sm">
              {t.booking.picked.replace('{when}', pickedText(draft.startsAt, draft.tz, clock))}
            </p>
            <OutsideNote draft={draft} />
          </section>
          <SeriesCheck draft={draft} />
        </>
      ) : (
        <p className="text-xs text-ink-3">{t.booking.pickSlotFirst}</p>
      )}
    </div>
  );
}
