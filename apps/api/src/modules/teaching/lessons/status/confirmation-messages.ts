import { bookingConfirmationTemplate, lessonWhenAt, lessonWhenText } from '@ab/shared';
import { ar } from '@/common/infra/i18n/server-text';
import { fill } from '@/modules/reporting/report-pdf';
import type { QueuedMessage } from '@/modules/teaching/scheduling/change-set';

/** A booked student and their guardian (students → guardians). */
export type Contact = {
  id: string;
  name: string;
  guardian: { id: string; phone_e164: string; tz: string } | null;
};

export type ConfirmedLesson = {
  id: string;
  starts_at: string;
  meeting_link: string | null;
  /** Named only when somebody else teaches this one lesson, at its own hour. */
  teacherName?: string;
};

const names = new Intl.ListFormat('ar', { type: 'conjunction' });

/**
 * The lesson as its confirmation names it: with no link when its teacher holds it in our classroom
 * (`auto` = usesPlatform(teachers.meeting_mode, settings.meeting_link_auto); booking_confirmation_plain; the classroom link goes with the same-day reminder). The lesson row
 * itself keeps its link.
 */
export const forMessages = <L extends ConfirmedLesson>(lesson: L, auto: boolean): L => (auto ? { ...lesson, meeting_link: null } : lesson);

function whenText({ starts_at, teacherName }: ConfirmedLesson, tz: string): string {
  const at = new Date(starts_at);
  if (!teacherName) return lessonWhenText(at, tz);
  const when = lessonWhenAt(at, { tz, locale: 'ar', cycle: '12' });
  return fill(ar.hr.standIn.confirmation, { when, teacher: teacherName });
}

/** One message per guardian (docs/10 §5.11, R-SCH-06, R-LES-02); dedup_key makes retries no-ops. */
export function confirmationMessages(
  lesson: ConfirmedLesson,
  contacts: readonly Contact[],
): QueuedMessage[] {
  const template = bookingConfirmationTemplate(lesson.meeting_link);
  const byGuardian = new Map<string, { guardian: NonNullable<Contact['guardian']>; names: string[] }>();
  for (const c of contacts) {
    if (!c.guardian) continue;
    const entry = byGuardian.get(c.guardian.id) ?? { guardian: c.guardian, names: [] };
    entry.names.push(c.name);
    byGuardian.set(c.guardian.id, entry);
  }
  return [...byGuardian.values()].map(({ guardian, names: list }) => ({
    phone_e164: guardian.phone_e164,
    guardian_id: guardian.id,
    lesson_id: lesson.id,
    template_key: template.key,
    template_params: {
      '1': names.format(list),
      '2': whenText(lesson, guardian.tz),
      ...(template.button ? { button: template.button } : {}),
    },
    dedup_key: `booking_confirmation:${lesson.id}:${guardian.id}`,
  }));
}
