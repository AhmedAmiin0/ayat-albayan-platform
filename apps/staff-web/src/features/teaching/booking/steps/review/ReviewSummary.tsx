import { joinNames } from '@ab/shared';
import { counted } from '@ab/core';
import type { ReactNode } from 'react';
import { type Clock, t, locale, teacherLabel, useClock, useViewerTz } from '@ab/web-kit';
import type { BookingDraft } from '@/features/teaching/booking/draft/draft';
import { InvoiceThumb } from '@/features/teaching/booking/invoice/InvoiceThumb';
import { PackagePrice } from '@/features/teaching/booking/steps/package/PackageStep';
import { ReviewDays } from './ReviewDays';
import { pickedText } from '@/features/teaching/booking/steps/slots/SlotStep';

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 border-b border-rule py-2.5 sm:grid-cols-[140px_minmax(0,1fr)]">
      <dt className="text-xs text-ink-3">{label}</dt>
      <dd className="text-sm">{children}</dd>
    </div>
  );
}

/** The invoice row: a small thumbnail (or the PDF tile) and where it came from. */
function InvoiceRow({ invoice }: { invoice: NonNullable<BookingDraft['invoice']> }) {
  return (
    <span className="flex flex-wrap items-center gap-3">
      <InvoiceThumb src={invoice.preview} mime={invoice.mime} className="h-14 min-w-14" />
      <span className="text-xs text-ink-2">
        {invoice.source === 'upload' ? invoice.name : t.booking.invoice.fromChat}
      </span>
    </span>
  );
}

/** The package row: name and price; the assistant's course shows its lesson count (no price). */
function PackageValue({ draft, students }: { draft: BookingDraft; students: number }) {
  if (draft.course) return <>{counted(t.schedule.lessonCount, draft.course.lessonsTotal)}</>;
  return (
    <>
      {t.enums.packageSize[draft.pkg]}
      {draft.kind === 'package' && (
        <>
          {' · '}
          <PackagePrice
            input={{
              pkg: draft.pkg,
              durationMin: draft.durationMin,
              country: draft.country,
              students,
            }}
          />
        </>
      )}
    </>
  );
}

type ViewerClock = Clock & { tz: string };

const reviewNames = (draft: BookingDraft): string[] =>
  draft.students.length > 0 ? draft.students.map((s) => s.name) : [draft.newStudent?.name ?? ''];

/** A makeup shows its one time; a course shows its first lesson. */
function startsText(draft: BookingDraft, clock: ViewerClock): string | null {
  if (!draft.startsAt) return null;
  const when = pickedText(draft.startsAt, draft.tz, clock);
  return draft.kind === 'makeup' ? when : t.booking.firstLesson.replace('{when}', when);
}

const startsLabel = (draft: BookingDraft) =>
  draft.kind === 'makeup' ? t.booking.makeup.timeLabel : t.booking.startsOn;

/** No invoice for a trial or for the assistant's course. */
const asksInvoice = (draft: BookingDraft) => draft.kind !== 'trial' && !draft.course;

/** The assistant's course shows its lesson count and end, no price or invoice (R-SCH-06). */
export function ReviewSummary({ draft }: { draft: BookingDraft }) {
  const clock = { ...useClock(), tz: useViewerTz() };
  const names = reviewNames(draft);
  const students = Math.max(1, draft.students.length);
  const { kind, missed, invoice } = draft;
  return (
    <dl>
      <Row label={t.booking.kind.label}>{t.booking.kind[kind]}</Row>
      <Row label={t.schedule.students}>{joinNames(names, locale)}</Row>
      {missed && (
        <Row label={t.booking.makeup.missedLabel}>
          {pickedText(missed.startsAt, draft.tz, clock)}
        </Row>
      )}
      <Row label={t.students.teacher}>{draft.teacher && teacherLabel(draft.teacher)}</Row>
      <Row label={startsLabel(draft)}>{startsText(draft, clock)}</Row>
      {kind !== 'makeup' && (
        <Row label={t.booking.pickDays}>
          <ReviewDays draft={draft} />
        </Row>
      )}
      <Row label={t.booking.pickDuration}>{t.enums.duration[draft.durationMin]}</Row>
      {kind !== 'makeup' && (
        <Row label={t.booking.pickPackage}>
          <PackageValue draft={draft} students={students} />
        </Row>
      )}
      {asksInvoice(draft) && (
        <Row label={t.booking.invoice.label}>
          {invoice ? <InvoiceRow invoice={invoice} /> : '—'}
        </Row>
      )}
    </dl>
  );
}
