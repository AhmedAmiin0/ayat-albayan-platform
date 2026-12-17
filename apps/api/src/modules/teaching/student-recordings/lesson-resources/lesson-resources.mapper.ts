import type { TablesInsert } from '@ab/db';
import {
  cleanFileName,
  LESSON_RESOURCE_TITLE_MAX,
  lessonResourceKindSchema,
  type LessonResourceCreate,
  type LessonResourceView,
} from '@ab/shared';
import type { SalesOwnership } from '@/modules/sales/sales';
import type { InsertContext, LessonResourceRow, SalesLessonFacts } from './lesson-resources.types';

type Insert = TablesInsert<'lesson_resources'>;
type StoredCreate = Exclude<LessonResourceCreate, { kind: 'link' }>;

/** A file's title: the teacher's, else its cleaned file name without the extension. */
const fileTitle = (body: Extract<StoredCreate, { kind: 'file' }>): string =>
  body.title ??
  (cleanFileName(body.name.replace(/\.[^./]+$/, ''), LESSON_RESOURCE_TITLE_MAX) || body.name);

const storedTitle = (body: StoredCreate): string =>
  body.kind === 'file' ? fileTitle(body) : body.title;

const durationOf = (body: StoredCreate): number | null =>
  body.kind === 'voice' ? body.duration_ms : null;

/** The row to insert; a file's path was checked before (it sits in this lesson's folder). */
export function insertRow(body: LessonResourceCreate, ctx: InsertContext): Insert {
  const base = {
    lesson_id: ctx.lesson.id,
    teacher_id: ctx.lesson.teacher_id,
    kind: body.kind,
    created_by: ctx.profileId,
  };
  if (body.kind === 'link') return { ...base, title: body.title, url: body.url };
  return {
    ...base,
    title: storedTitle(body),
    storage_path: body.path,
    mime: body.mime,
    size_bytes: body.size,
    duration_ms: durationOf(body),
  };
}

/** A link keeps its address; a file shows its signed one (null when signing failed). */
export function resourceView(row: LessonResourceRow, signed: ReadonlyMap<string, string>) {
  const url = row.storage_path === null ? row.url : (signed.get(row.storage_path) ?? null);
  const view: LessonResourceView = {
    id: row.id,
    lesson_id: row.lesson_id,
    kind: lessonResourceKindSchema.parse(row.kind),
    title: row.title,
    url,
    mime: row.mime,
    size_bytes: row.size_bytes,
    duration_ms: row.duration_ms,
    created_at: row.created_at,
  };
  return view;
}

/** The stored objects to sign for a page of rows. */
export const storedPaths = (rows: readonly LessonResourceRow[]): string[] =>
  rows.flatMap((r) => (r.storage_path === null ? [] : [r.storage_path]));

const NO_FACTS: SalesLessonFacts = { rule: null, lesson_students: [] };

/** is_my_sales_lesson: booked from one of her leads, or a lesson of one of her students. */
export function salesOwnsLesson(own: SalesOwnership, lesson: SalesLessonFacts | null): boolean {
  const { rule, lesson_students } = lesson ?? NO_FACTS;
  const fromLead = own.leadIds.some((id) => id === rule?.created_from_lead_id);
  return fromLead || lesson_students.some((s) => own.studentIds.includes(s.student_id));
}
