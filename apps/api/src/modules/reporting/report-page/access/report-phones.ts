import { REPORT_CODE_TARGETS, type ReportAccessView, type ReportCodeTarget } from '@ab/shared';
import { phoneTail } from '@/common/rules/phone-mask';
import type { PageFacts } from '@/modules/reporting/report-page/report-page.types';

/** Who the report is about, and whether it was sent to the family (lesson_reports.sent_at). */
interface PhoneSource {
  facts: PageFacts;
  sent: boolean;
}

/**
 * The phone ON FILE of each code target: the student's guardian, only once the report was sent
 * to them (as the portal and the signed-in page).
 */
const PHONES: Record<ReportCodeTarget, (s: PhoneSource) => string | null> = {
  family: (s) => (s.sent ? (s.facts.student.guardian?.phone_e164 ?? null) : null),
};

export const phoneOf = (source: PhoneSource, to: ReportCodeTarget): string | null =>
  PHONES[to](source);

/** The targets with a phone on file, each masked. */
export function phoneChoices(source: PhoneSource): ReportAccessView['to'] {
  return REPORT_CODE_TARGETS.flatMap((to) => {
    const phone = phoneOf(source, to);
    return phone ? [{ to, masked: phoneTail(phone) }] : [];
  });
}
