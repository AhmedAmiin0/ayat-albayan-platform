import { z } from 'zod';
import { CRM_NOTE_MAX } from '../../../inbox/contracts';
import {
  crmImportInvalidReasonSchema,
  crmImportPhoneFailureSchema,
  type CrmImportInvalidReason,
} from '../import-rows.schemas';
import type { CrmRowReading } from '../import-rows.types';

const BY_FAILURE = z
  .record(crmImportPhoneFailureSchema, crmImportInvalidReasonSchema)
  .readonly()
  .decode({
    empty: 'no_phone_or_handle',
    invalid: 'invalid_phone',
    ambiguous: 'ambiguous_phone',
    damaged: 'damaged_phone',
  });

/** The columns' own limits: contacts.display_name, tags.name, the note body, a field value. */
const tooLongSchema = crmImportInvalidReasonSchema.extract([
  'name_too_long',
  'tag_too_long',
  'note_too_long',
  'value_too_long',
]);
const LIMIT = z.record(tooLongSchema, z.int().min(1)).readonly().decode({
  name_too_long: 200,
  tag_too_long: 60,
  note_too_long: CRM_NOTE_MAX,
  value_too_long: 500,
});

const TEXTS = z
  .record(tooLongSchema, z.custom<(r: CrmRowReading) => readonly string[]>())
  .readonly()
  .decode({
    name_too_long: (r) => (r.name === null ? [] : [r.name]),
    tag_too_long: (r) => r.tags,
    note_too_long: (r) => (r.note === null ? [] : [r.note]),
    value_too_long: (r) => r.fieldCells,
  });

const tooLong = (r: CrmRowReading): CrmImportInvalidReason | null =>
  tooLongSchema.options.find((reason) =>
    TEXTS[reason](r).some((text) => text.length > LIMIT[reason]),
  ) ?? null;

/** Checked in order; the first reason found holds the row back. */
const REFUSALS: readonly ((r: CrmRowReading) => CrmImportInvalidReason | null)[] = [
  (r) => (r.phone === null || r.phone.ok ? null : BY_FAILURE[r.phone.reason]),
  tooLong,
  (r) => (r.badField ? 'invalid_field' : null),
  (r) => (r.phone === null && r.handles.length === 0 ? 'no_phone_or_handle' : null),
];

/** Why a row is held back (docs/77 «Import», review 2.12), or null when it can be imported. */
export const refusalOf = (reading: CrmRowReading): CrmImportInvalidReason | null =>
  REFUSALS.reduce<CrmImportInvalidReason | null>((found, check) => found ?? check(reading), null);
