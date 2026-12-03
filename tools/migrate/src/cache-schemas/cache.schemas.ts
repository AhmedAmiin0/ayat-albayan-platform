// The shapes of the git-ignored cache/ and out/ files, so a stale or hand-edited file fails on
// read instead of deep inside a stage.
import { z } from 'zod';
import type { SheetManifest } from '../sources/extract-sheets.ts';
import type { ZipEntryInfo } from '../sources/zip.ts';
import type { ReviewPlan } from '../report/review.ts';
import { APPLY_ORDER, type CrmRow, type SourceRow } from '../types.ts';

const entity = z.enum(APPLY_ORDER);
const target = z.enum(['local', 'staging', 'production']);
const sourceAlias = z.enum(['HUB', 'BOOK', 'REP', 'SUBS', 'HEART', 'FIN', 'ATT', 'CRM']);
const issueCode = z.enum([
  'test_row',
  'bad_date',
  'bad_phone',
  'unknown_teacher',
  'duplicate',
  'conflict',
  'merge_candidate',
  'sibling_split',
  'free_text_number',
  'unmapped_value',
  'missing_field',
  'missing_ref',
  'status_downgrade',
]);
const severity = z.enum(['reject', 'review', 'warn']);
const action = z.enum(['create', 'update', 'skip', 'adopt']);
const tally = z.enum([...action.options, 'reject', 'review']);

const scalar = z.union([z.string(), z.number(), z.boolean(), z.null()]);
const columnValue = z.union([
  scalar,
  z.array(scalar),
  z.record(z.string(), z.unknown()),
  z.array(z.looseObject({})),
]);

const sourceRef = z.object({
  source: sourceAlias,
  tab: z.string(),
  row: z.number(),
  file: z.string().optional(),
  id: z.string().optional(),
});
const naturalKey = z.object({ entity, key: z.string() });

const planItem = z.object({
  key: naturalKey,
  action,
  targetId: z.string().nullable(),
  hash: z.string(),
  record: z.object({
    columns: z.record(z.string(), columnValue),
    refs: z.record(z.string(), naturalKey),
    aliases: z.array(z.string()).optional(),
  }),
  ref: sourceRef,
});

const rowIssue = z.object({
  code: issueCode,
  severity,
  entity,
  ref: sourceRef,
  field: z.string().optional(),
  detail: z.string().optional(),
});

const fieldChange = z.object({
  entity,
  key: z.string(),
  ref: sourceRef,
  field: z.string(),
  from: z.unknown(),
  to: z.unknown(),
});

const plan = z.object({
  target,
  createdAt: z.string(),
  items: z.array(planItem),
  issues: z.array(rowIssue),
  counts: z.partialRecord(entity, z.record(tally, z.number())),
  changes: z.array(fieldChange).optional(),
}) satisfies z.ZodType<ReviewPlan>;

const sourceRows = z.array(
  z.object({ ref: sourceRef, fields: z.record(z.string(), scalar) }),
) satisfies z.ZodType<SourceRow[]>;

const sheetManifest = z.object({
  zip: z.string(),
  sha256: z.string(),
  extractedAt: z.string(),
  rows: z.record(z.string(), z.number()),
  unknownHeaders: z.record(z.string(), z.array(z.string())),
}) satisfies z.ZodType<SheetManifest>;

const nameMap = z.record(z.string(), z.string());

/** One schema per cache/ or out/ file that a stage reads back. */
export const cacheSchemas = {
  plan,
  sourceRows,
  sheetManifest,
  zipEntries: z.array(z.object({ name: z.string(), size: z.number() })) satisfies z.ZodType<
    ZipEntryInfo[]
  >,
  crmRows: z.array(z.record(z.string(), z.unknown())) satisfies z.ZodType<CrmRow[]>,
  crmCursor: nameMap,
  approvedPdfs: z.array(z.string()),
  teacherDirectory: z.object({ names: nameMap.optional(), aliases: nameMap.optional() }),
};
