import { EMPTY_STUDENT, type CreateStudentValues } from '@/features/people/students';
import type { Clock } from '@ab/web-kit';
import { clockRange } from '@ab/time';
import { hhmmText, t } from '@ab/web-kit';
import type { InboxLead } from '@/features/messaging/inbox/api/api';
import { qualForm } from './qualification/qualification-form';

export interface SummaryRow {
  label: string;
  value: string;
}

const CITY: Record<string, string | undefined> = t.tz;
const WEEKDAY: Record<string, string | undefined> = t.enums.weekday;

type Qual = ReturnType<typeof qualForm>;

const genderText = (q: Qual): string => (q.gender ? t.enums.gender[q.gender] : '');

const daysText = (q: Qual): string =>
  q.available_days.map((d) => WEEKDAY[String(d)] ?? String(d)).join(t.common.listSeparator);

function hoursText(q: Qual, clock: Clock): string {
  const [from, to] = [q.preferred_from, q.preferred_to].map((v) => (v ? hhmmText(v, clock) : ''));
  return from && to ? clockRange(from, to, clock) : from || to || '';
}

/**
 * The lead's key facts (the hours in the viewer's clock), only the filled ones, in the
 * registration form's order.
 */
export function leadSummary(lead: InboxLead, clock: Clock): SummaryRow[] {
  const q = qualForm(lead.qualification);
  const tz = q.tz || lead.tz || '';
  const rows: SummaryRow[] = [
    { label: t.leads.studentName, value: q.student_name },
    { label: t.leads.studentAge, value: q.age },
    { label: t.leads.gender, value: genderText(q) },
    { label: t.guardians.name, value: q.guardian_name },
    { label: t.leads.country, value: q.country },
    { label: t.students.tz, value: tz ? (CITY[tz] ?? tz) : '' },
    { label: t.leads.availableDays, value: daysText(q) },
    { label: t.leads.preferredTime, value: hoursText(q, clock) },
  ];
  return rows.filter((r) => r.value.trim() !== '');
}

/** The thread's phone is the guardian's. */
export function registerInitial(lead: InboxLead): Partial<CreateStudentValues> {
  const q = qualForm(lead.qualification);
  return {
    name: q.student_name,
    guardianPhone: lead.phone_e164,
    guardianName: q.guardian_name || lead.name || '',
    age: q.age,
    gender: q.gender,
    tz: q.tz || lead.tz || EMPTY_STUDENT.tz,
    source: lead.source,
    program: 'quran',
  };
}
