// Rules from the import date on, Asia/Riyadh wall clock; the horizon job makes lessons.
import type { SourceBundle } from '../../../entities/contract.ts';
import { keys } from '../../../keys.ts';
import { text } from '../../../sources/sheets/cells.ts';
import { type IssueInput, issuesFor } from '../../../sources/sheets/issues.ts';
import { packageSize } from '../../../sources/values.ts';
import type { NaturalKey, RowIssue, SourceRow, TargetRecord } from '../../../types.ts';
import { type StudentIndex, studentIndex } from '../../people/match.ts';
import { bookingWho } from '../booking-row.ts';
import { bookingRows, bookingSlot } from '../booking-slot.ts';

export const SHEET_TZ = 'Asia/Riyadh';

export interface BookingRule {
  ref: SourceRow['ref'];
  key: NaturalKey;
  students: NaturalKey[];
  record: TargetRecord;
  issues: RowIssue[];
}

export type RuleResult =
  | BookingRule
  | { ref: SourceRow['ref']; issues: RowIssue[]; key?: undefined };

export const isBookingRule = (r: RuleResult): r is BookingRule => r.key !== undefined;

/** The first day lessons may be created: `--from`, else the run's local date. */
export const importFrom = (bundle: Pick<SourceBundle, 'from' | 'today'>): string =>
  bundle.from ?? bundle.today;

function rowPackage(f: SourceRow['fields'], issue: (i: IssueInput) => RowIssue) {
  const pkgText = text(f.package_text);
  const pkg = packageSize(pkgText) ?? null;
  const unmapped = pkgText && !pkg;
  return {
    pkg,
    issues: unmapped
      ? [issue({ code: 'unmapped_value', severity: 'warn', field: 'package_text' })]
      : [],
  };
}

const ruleStatus = (until: string | null, today: string): string =>
  until && until < today ? 'ended' : 'active';

function ruleOf(
  row: SourceRow,
  o: { ix: StudentIndex; today: string; from: string },
): RuleResult | null {
  const f = row.fields;
  const issue = issuesFor('schedule_rules', row.ref);
  const fail = (i: IssueInput) => ({ ref: row.ref, issues: [issue(i)] });
  const slot = bookingSlot(f, o.from);
  if (slot.kind === 'issue' && text(f.recurrence)) return fail(slot.issue);
  if (slot.kind !== 'rule') return null;
  const who = bookingWho(row, o.ix);
  if (!('teacher' in who)) return fail(who);
  const { pkg, issues } = rowPackage(f, issue);
  const { rec } = slot;
  return {
    ref: row.ref,
    key: keys.scheduleRule({ teacher: who.teacher, students: who.students.map((k) => k.key) }),
    students: who.students,
    issues,
    record: {
      columns: {
        duration_min: slot.duration,
        start_time_local: slot.time,
        tz: SHEET_TZ,
        byday: rec.byday,
        starts_on: slot.date, // clamped to --from on create only (delta/scope.ts)
        ends_on: rec.until,
        status: ruleStatus(rec.until, o.today),
        package: pkg,
      },
      refs: { teacher_id: keys.teacher(who.teacher) },
    },
  };
}

/** HUB rows first, BOOK after: with prefer 'last' the later (newer sync) row wins (B1). */
export function bookingRules(bundle: SourceBundle): RuleResult[] {
  const ix = studentIndex(bundle.earlier.get('students'));
  const o = { ix, today: bundle.today, from: importFrom(bundle) };
  return bookingRows(bundle.sheets).flatMap((r) => ruleOf(r, o) ?? []);
}
