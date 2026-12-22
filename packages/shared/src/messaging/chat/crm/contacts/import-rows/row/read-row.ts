import { CRM_HANDLE_CHANNELS, type CrmHandle, type CrmImportTargetKind } from '../../contracts';
import { parseFieldValue } from '../../field-value';
import type {
  CrmFieldLike,
  CrmImportDraft,
  CrmReadRow,
  CrmRowContext,
  CrmRowReading,
} from '../import-rows.types';
import { localPhone } from './local-phone';
import { normalizeHandle } from './normalize-handle';
import { refusalOf } from './row-refusals';
import { uniqueBy } from '../unique';

const TAG_SEPARATORS = /[,،;]/;
/**
 * The invalid-rows download puts one apostrophe before = + - @, a tab and a carriage return
 * (safeText); a re-upload drops it.
 */
const ESCAPED = /^'(?=[=+\-@\t\r])/;

interface Cells {
  cells: readonly string[];
  ctx: CrmRowContext;
}

const cellAt = (cells: readonly string[], i: number): string =>
  (cells[i] ?? '').replace(ESCAPED, '').trim();

/** The filled cells of the columns mapped to `kind`, trimmed, in column order. */
const filled = ({ cells, ctx }: Cells, kind: CrmImportTargetKind): string[] =>
  ctx.mapping
    .flatMap((target, i) => (target.kind === kind ? [cellAt(cells, i)] : []))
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
    const raw = cellAt(cells, i);
    return field === undefined || raw === '' ? [] : [{ field, raw }];
  });

function readingOf(row: Cells): CrmRowReading {
  const phoneCell = filled(row, 'phone')[0];
  const cells = fieldCells(row);
  const parsed = cells.map(({ field, raw }) => ({
    id: field.id,
    result: parseFieldValue(field, raw),
  }));
  const notes = filled(row, 'note');
  return {
    phone: phoneCell === undefined ? null : localPhone(phoneCell, row.ctx.country),
    handles: uniqueBy(handlesOf(row), (h) => `${h.channel}:${h.handle}`),
    // The first filled column of a field wins: a later one is spread under it.
    values: parsed.reduce<Record<string, string>>(
      (all, { id, result }) => (result.ok ? { [id]: result.value, ...all } : all),
      {},
    ),
    badField: parsed.some(({ result }) => !result.ok),
    fieldCells: cells.map((c) => c.raw),
    name: filled(row, 'name')[0] ?? null,
    tags: tagsOf(row),
    note: notes.length === 0 ? null : notes.join('\n'),
  };
}

const draftOf = (rowNo: number, reading: CrmRowReading): CrmImportDraft => ({
  row_no: rowNo,
  phone: reading.phone?.ok === true ? reading.phone.e164 : null,
  name: reading.name,
  handles: reading.handles,
  tag_names: reading.tags,
  values: reading.values,
  note: reading.note,
});

/** One data row as a draft, or the first reason it is held back. */
export function readRow(cells: readonly string[], rowNo: number, ctx: CrmRowContext): CrmReadRow {
  const reading = readingOf({ cells, ctx });
  const reason = refusalOf(reading);
  return reason === null
    ? { kind: 'draft', draft: draftOf(rowNo, reading) }
    : { kind: 'invalid', row: { row_no: rowNo, reason } };
}
