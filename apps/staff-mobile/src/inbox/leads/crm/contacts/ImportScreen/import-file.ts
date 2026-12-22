import { CRM_IMPORT_MAX_BYTES } from '@ab/shared';
import { t } from '@ab/mobile-kit';
import type { PickedCsv } from './picker';

const C = t.crm.contacts.common.errors;

const CHECKS: readonly (readonly [(f: PickedCsv) => boolean, string])[] = [
  [(f) => !/\.csv$/i.test(f.name), C.not_csv],
  [(f) => f.size === 0, C.empty_file],
  [(f) => f.size > CRM_IMPORT_MAX_BYTES, C.file_too_large],
];

/** The server's own refusals of a file, said before it is sent; null when it may go. */
export const fileProblem = (file: PickedCsv): string | null =>
  CHECKS.find(([bad]) => bad(file))?.[1] ?? null;
