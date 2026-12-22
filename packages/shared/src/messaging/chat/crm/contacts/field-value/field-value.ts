import { asciiDigits } from '@ab/core';
import type { CrmFieldKind } from '../contracts';
import { parseDay } from './field-date';
import type { CrmFieldRule, CrmFieldValueResult } from './field-value.types';

// The canonical text of a contact's field value per kind; the API checks PUT …/fields/:fieldId
// and the import with this same code, so a value reads the same however it was typed.
const TEXT_MAX = 500;
const NUMBER = /^[+-]?(?:\d+\.?\d*|\.\d+)$/;

const BOOLEANS = new Map<string, 'true' | 'false'>([
  ['نعم', 'true'],
  ['لا', 'false'],
  ['yes', 'true'],
  ['no', 'false'],
  ['true', 'true'],
  ['false', 'false'],
  ['1', 'true'],
  ['0', 'false'],
]);

const fold = (text: string): string => text.trim().toLowerCase();

const text = (raw: string): string | null => {
  const trimmed = raw.trim();
  return trimmed.length >= 1 && trimmed.length <= TEXT_MAX ? trimmed : null;
};

const number = (raw: string): string | null => {
  const written = asciiDigits(raw).trim().replace('٫', '.');
  const parsed = Number(written);
  return NUMBER.test(written) && Number.isFinite(parsed) ? String(parsed) : null;
};

const READERS: Readonly<
  Record<CrmFieldKind, (raw: string, choices: readonly string[]) => string | null>
> = {
  text,
  number,
  date: parseDay,
  boolean: (raw) => BOOLEANS.get(fold(asciiDigits(raw))) ?? null,
  choice: (raw, choices) => choices.find((c) => fold(c) === fold(raw)) ?? null,
};

export function parseFieldValue(field: CrmFieldRule, raw: string): CrmFieldValueResult {
  const value = READERS[field.kind](raw, field.choices);
  return value === null ? { ok: false } : { ok: true, value };
}
