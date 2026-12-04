// Job applicants from the conversation and hiring-reply tabs (C4); one per phone; pure.
import type { EntityModule, SourceBundle } from '../../entities/contract.ts';
import { keys } from '../../keys.ts';
import { phoneCell, text } from '../../sources/sheets/cells.ts';
import { accepted, issueOnly, issuesFor } from '../../sources/sheets/issues.ts';
import { testReason } from '../../sources/sheets/test-rows.ts';
import { sheetLeadStatus } from '../../sources/values.ts';
import { sheetDay, zonedToUtc } from '../../time.ts';
import type { Mapped, RowIssue, SourceRow } from '../../types.ts';

interface Applicant {
  ref: SourceRow['ref'];
  name: string | null;
  notes: string | null;
  /** The conversation day in the sheet, a Riyadh wall-clock date. */
  day: string | null;
}

function applicantRows(bundle: SourceBundle): SourceRow[] {
  const isJob = (r: SourceRow) => sheetLeadStatus(text(r.fields.status)) === 'job_applicant';
  return [
    ...(bundle.sheets.hub_conversations ?? []).filter(isJob),
    ...(bundle.sheets.book_conversations ?? []).filter(isJob),
    ...(bundle.sheets.hub_job_replies ?? []),
  ];
}

const earlier = (a: string | null, b: string | null) => [a, b].filter((d) => d).sort()[0] ?? null;

/** The first row of a phone wins; later rows fill its empty name and notes and an earlier day. */
function merged(prev: Applicant | undefined, next: Applicant): Applicant {
  if (!prev) return next;
  const name = prev.name ?? next.name;
  return { ...prev, name, notes: prev.notes ?? next.notes, day: earlier(prev.day, next.day) };
}

/** The applicant's first conversation day, else the import time stands as created_at. */
function appliedAt(day: string | null): { created_at?: string } {
  if (!day) return {};
  return { created_at: zonedToUtc({ date: day, time: '00:00', tz: 'Asia/Riyadh' }).toISOString() };
}

export function mapJobApplicants(bundle: SourceBundle): Mapped[] {
  const byPhone = new Map<string, Applicant>();
  const issues: RowIssue[] = [];
  for (const r of applicantRows(bundle)) {
    const issue = issuesFor('job_applicants', r.ref);
    const name = text(r.fields.name);
    const phone = phoneCell(r.fields.phone);
    if (testReason({ names: [name], phone: phone.ok ? phone.e164 : null })) {
      issues.push(issue({ code: 'test_row', severity: 'reject' }));
      continue;
    }
    if (!phone.ok) {
      issues.push(
        issue({ code: 'bad_phone', severity: 'reject', field: 'phone', detail: phone.reason }),
      );
      continue;
    }
    byPhone.set(
      phone.e164,
      merged(byPhone.get(phone.e164), {
        ref: r.ref,
        name,
        notes: text(r.fields.summary),
        day: sheetDay(text(r.fields.date)),
      }),
    );
  }
  const ok = [...byPhone].map(([phone, a]) =>
    accepted({
      key: keys.jobApplicant(phone),
      ref: a.ref,
      columns: {
        phone_e164: phone,
        name: a.name,
        status: 'new',
        notes: a.notes,
        ...appliedAt(a.day),
      },
    }),
  );
  return [...ok, ...issueOnly(issues)];
}

export const jobApplicantsModule: EntityModule = {
  entity: 'job_applicants',
  table: 'job_applicants',
  adoptBy: 'phone_e164',
  map: mapJobApplicants,
};
