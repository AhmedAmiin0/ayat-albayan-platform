import { asciiDigits, normalizePhone } from '@ab/core';
import { z } from 'zod';
import { crmImportCountrySchema, type CrmImportCountry } from '../../contracts';
import type { CrmImportPhoneFailure } from '../import-rows.schemas';
import type { CrmLocalPhone } from '../import-rows.types';

// docs/77 «Import»: a local number takes the wizard's country; a number that still reads two
// ways, or that a spreadsheet turned into a float, is held back and never guessed.
const DIAL = z
  .record(crmImportCountrySchema, z.string().regex(/^\+[1-9][0-9]*$/))
  .readonly()
  .decode({ SA: '+966', EG: '+20', AE: '+971', QA: '+974', KW: '+965', OM: '+968' });

/** «trunk»: a local number starts with one 0; «bare»: it is the 8-digit national number. */
const localFormSchema = z.enum(['trunk', 'bare']);
const LOCAL_FORM = z
  .record(crmImportCountrySchema, localFormSchema)
  .readonly()
  .decode({ SA: 'trunk', EG: 'trunk', AE: 'trunk', QA: 'bare', KW: 'bare', OM: 'bare' });
const NATIONAL = z
  .record(localFormSchema, z.instanceof(RegExp))
  .readonly()
  .decode({ trunk: /^0([1-9][0-9]*)$/, bare: /^([1-9][0-9]{7})$/ });

/** E notation, a decimal or grouping comma (Arabic ones too), or a single decimal point. */
const DAMAGE: readonly RegExp[] = [/[0-9][eE][+-]?[0-9]/, /[,٫٬]/, /^\+?[0-9]+\.[0-9]+$/];
const NOISE = /[\s\-().\u200e\u200f\u202a-\u202e]/g;
const BARE_LENGTH = /^[0-9]{8,15}$/;

interface Cell {
  compact: string;
  digits: string;
  country: CrmImportCountry;
}

const viaCore = (written: string): CrmLocalPhone => {
  const phone = normalizePhone(written);
  return phone.ok ? { ok: true, e164: phone.e164 } : { ok: false, reason: 'invalid' };
};

const failed =
  (reason: CrmImportPhoneFailure, when: (cell: Cell) => boolean) =>
  (cell: Cell): CrmLocalPhone | null =>
    when(cell) ? { ok: false, reason } : null;

const local = (cell: Cell): CrmLocalPhone | null => {
  const national = NATIONAL[LOCAL_FORM[cell.country]].exec(cell.digits)?.[1];
  return national === undefined ? null : viaCore(`${DIAL[cell.country]}${national}`);
};

/** In order: the first reader that applies (not null) reads the cell. */
const READERS: readonly ((cell: Cell) => CrmLocalPhone | null)[] = [
  failed('empty', (c) => c.compact === ''),
  failed('damaged', (c) => DAMAGE.some((re) => re.test(c.compact))),
  (c) => (/^(\+|00)/.test(c.digits) ? viaCore(c.digits) : null),
  local,
  (c) => (/^[1-9]/.test(c.digits) && normalizePhone(c.digits).ok ? viaCore(c.digits) : null),
  failed('ambiguous', (c) => BARE_LENGTH.test(c.digits)),
];

/** A phone cell of the file as E.164, read in the wizard's default country. */
export function localPhone(raw: string, country: CrmImportCountry): CrmLocalPhone {
  const compact = asciiDigits(raw).replace(/\s/g, '');
  const cell = { compact, digits: compact.replace(NOISE, ''), country };
  const read = READERS.reduce<CrmLocalPhone | null>((found, reader) => found ?? reader(cell), null);
  return read ?? { ok: false, reason: 'invalid' };
}
