import { z } from 'zod';
import { CRM_HANDLE_CHANNELS, type CrmHandle, type CrmImportTargetKind } from '../contracts';
import { parseFieldValue } from '../field-value';
import {
  crmImportInvalidReasonSchema,
  crmImportPhoneFailureSchema,
  type CrmImportInvalidReason,
} from './import-rows.schemas';
import type {
  CrmFieldLike,
  CrmImportDraft,
  CrmLocalPhone,
  CrmReadRow,
  CrmRowContext,
} from './import-rows.types';
import { localPhone } from './local-phone';
import { normalizeHandle } from './normalize-handle';
import { uniqueBy } from './unique';

const BY_FAILURE = z
  .record(crmImportPhoneFailureSchema, crmImportInvalidReasonSchema)
  .readonly()
  .decode({
    empty: 'no_phone_or_handle',
    invalid: 'invalid_phone',
    ambiguous: 'ambiguous_phone',
    damaged: 'damaged_phone',
  });

const TAG_SEPARATORS = /[,،;]/;

interface Cells {
  cells: readonly string[];
  ctx: CrmRowContext;
}

/** The filled cells of the columns mapped to `kind`, trimmed, in column order. */
const filled = ({ cells, ctx }: Cells, kind: CrmImportTargetKind): string[] =>
  ctx.mapping
    .flatMap((target, i) => (target.kind === kind ? [(cells[i] ?? '').trim()] : []))
    .filter((cell) => cell !== '');

const handlesOf = (row: Cells): CrmHandle[] =>
  CRM_HANDLE_CHANNELS.flatMap((channel) =>
    filled(row, channel).flatMap((cell) => {
      const handle = normalizeHandle(cell);
      return handle === null ? [] : [{ channel, handle }];
    }),
  );

const tagsOf = (row: Cells): string[] => {
  const names = filled(row, 'tags').flatMap((cell) => cell.split(TAG_SEPARATORS));
  const trimmed = names.map((name) => name.trim()).filter((name) => name !== '');
  return uniqueBy(trimmed, (name) => name.toLowerCase());
};

interface FieldCell {
  field: CrmFieldLike;
  raw: string;
}

/** The filled cells of the columns mapped to a field that still exists. */
const fieldCells = ({ cells, ctx }: Cells): FieldCell[] =>
  ctx.mapping.flatMap((target, i) => {
    const field = target.kind === 'field' ? ctx.fields.get(target.field_id) : undefined;
    const raw = (cells[i] ?? '').trim();
    return field === undefined || raw === '' ? [] : [{ field, raw }];
  });

interface Reading {
  phone: CrmLocalPhone | null;
  handles: CrmHandle[];
  values: Record<string, string>;
  badField: boolean;
}

function readingOf(row: Cells): Reading {
  const phoneCell = filled(row, 'phone')[0];
  const parsed = fieldCells(row).map(({ field, raw }) => ({
    id: field.id,
    result: parseFieldValue(field, raw),
  }));
  return {
    phone: phoneCell === undefined ? null : localPhone(phoneCell, row.ctx.country),
    handles: uniqueBy(handlesOf(row), (h) => `${h.channel}:${h.handle}`),
    // The first filled column of a field wins: a later one is spread under it.
    values: parsed.reduce<Record<string, string>>(
      (all, { id, result }) => (result.ok ? { [id]: result.value, ...all } : all),
      {},
    ),
    badField: parsed.some(({ result }) => !result.ok),
  };
}

/** Checked in order; the first reason found holds the row back. */
const REFUSALS: readonly ((r: Reading) => CrmImportInvalidReason | null)[] = [
  (r) => (r.phone === null || r.phone.ok ? null : BY_FAILURE[r.phone.reason]),
  (r) => (r.badField ? 'invalid_field' : null),
  (r) => (r.phone === null && r.handles.length === 0 ? 'no_phone_or_handle' : null),
];

const refusalOf = (reading: Reading): CrmImportInvalidReason | null =>
  REFUSALS.reduce<CrmImportInvalidReason | null>((found, check) => found ?? check(reading), null);

function draftOf(row: Cells, rowNo: number, reading: Reading): CrmImportDraft {
  const notes = filled(row, 'note');
  return {
    row_no: rowNo,
    phone: reading.phone?.ok === true ? reading.phone.e164 : null,
    name: filled(row, 'name')[0] ?? null,
    handles: reading.handles,
    tag_names: tagsOf(row),
    values: reading.values,
    note: notes.length === 0 ? null : notes.join('\n'),
  };
}

/** One data row as a draft, or the first reason it is held back. */
export function readRow(cells: readonly string[], rowNo: number, ctx: CrmRowContext): CrmReadRow {
  const row = { cells, ctx };
  const reading = readingOf(row);
  const reason = refusalOf(reading);
  return reason === null
    ? { kind: 'draft', draft: draftOf(row, rowNo, reading) }
    : { kind: 'invalid', row: { row_no: rowNo, reason } };
}
