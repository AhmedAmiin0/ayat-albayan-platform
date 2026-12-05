import type { Json } from '@ab/db';
import {
  attended,
  JUZ_NAMES,
  keptContent,
  legacyGrades,
  legacyTexts,
  reportContentSchema,
  suggestHomework,
  suggestNextPlan,
  type ReportContent,
  type ReportV2Draft,
  type ReportV2Submit,
  type ReportView,
} from '@ab/shared';
import { ar } from '@/common/infra/i18n/server-text';
import {
  formColumns,
  submitColumns,
  type FormColumns,
} from '@/modules/reporting/reports/report.mapper';

interface StoredForm {
  form_version: number;
  content: Json | null;
}

/** A whole-juz part in the sheet text, named as the family report names it. */
const juzLabel = (juz: number): string =>
  ar.reports.v2.juzValue
    .replace('{juz}', String(juz))
    .replace('{name}', JUZ_NAMES[juz - 1] ?? '');

/**
 * The stored v2 content, re-read through the schema (defaults filled); null on v1 or a row it
 * cannot read.
 */
export function storedContent(row: StoredForm): ReportContent | null {
  if (row.form_version !== 2 || row.content === null) return null;
  const parsed = reportContentSchema.safeParse(row.content);
  return parsed.success ? parsed.data : null;
}

/** The two ReportView fields of the new form. */
export function v2Fields(row: StoredForm): Pick<ReportView, 'form_version' | 'content'> {
  return { form_version: row.form_version === 2 ? 2 : 1, content: storedContent(row) };
}

/**
 * content is plain JSON (strings, numbers, nulls, arrays); TS cannot see the zod output as Json.
 */
const asJson = (content: ReportContent) => content as unknown as Json;

/**
 * v2 autosave → columns: the v1 columns the forms share (attendance, program, overall, notes,
 * homework, next plan) through formColumns, and the content when sent. Only keys sent are written.
 */
export function v2DraftColumns(form: Partial<ReportV2Draft>): FormColumns {
  const { content, ...shared } = form;
  const out = formColumns(shared);
  if (content !== undefined) out.content = asJson(content);
  return out;
}

/** Left untouched on the form: the suggestion it showed, in Arabic (the family's report). */
const orSuggested = (
  sent: string | null | undefined,
  quran: boolean,
  suggest: () => string | null,
) => (sent === undefined && quran ? suggest() : sent);

/** The v1 columns an attended lesson also fills, for the history. */
function attendedFields(form: ReportV2Submit, content: ReportContent) {
  const legacy = legacyGrades(content);
  const quran = form.program === 'quran';
  const suggest = ar.reports.v2.suggest;
  return {
    ...legacyTexts(content, (topic) => ar.reports.v2.tajweed[topic], juzLabel),
    overall: form.overall,
    homework: orSuggested(form.homework, quran, () => suggestHomework(content, suggest)),
    nextPlan: orSuggested(form.nextPlan, quran, () => suggestNextPlan(content, suggest)),
    grades: {
      recitation: legacy.grade_recitation,
      memorization: legacy.grade_memorization,
      revision: legacy.grade_revision,
    },
  };
}

/** Absent or excused stores only the note; attended also fills v1 columns for history. */
export function v2SubmitColumns(form: ReportV2Submit): {
  columns: FormColumns;
  content: ReportContent;
} {
  const present = form.attendance ? attended(form.attendance) : false;
  const content = form.attendance
    ? keptContent(form.attendance, form.program, form.content)
    : form.content;
  const columns = submitColumns({
    attendance: form.attendance,
    program: form.program,
    notes: form.notes,
    ...(present ? attendedFields(form, content) : {}),
  });
  return { columns, content };
}

/** The content as the RPC payload carries it. */
export const contentJson = asJson;
