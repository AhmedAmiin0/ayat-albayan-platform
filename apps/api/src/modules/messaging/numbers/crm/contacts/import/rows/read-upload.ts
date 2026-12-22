import { CRM_IMPORT_MAX_BYTES, decodeCsv, parseCsv, type CrmImportUpload } from '@ab/shared';
import { badRequest } from '@/common/http/errors';

const BASE64 = /^[A-Za-z0-9+/]*={0,2}$/;

/**
 * The uploaded file's header and rows, parsed on the server only (docs/77-crm-contacts-plan
 * «Import»): at most 5 MB of UTF-8 (with or without a BOM) or windows-1256, 5,000 rows and 60
 * columns. 400 file_too_large, not_csv, empty_file, too_many_rows or too_many_columns.
 */
export function readUpload(upload: CrmImportUpload): { header: string[]; rows: string[][] } {
  if (!BASE64.test(upload.data_base64)) throw badRequest('not_csv');
  const bytes = Buffer.from(upload.data_base64, 'base64');
  if (bytes.length > CRM_IMPORT_MAX_BYTES) throw badRequest('file_too_large');
  if (bytes.length === 0) throw badRequest('empty_file');
  const parsed = parseCsv(decodeCsv(new Uint8Array(bytes)).text);
  if (!parsed.ok) throw badRequest(parsed.code);
  return { header: parsed.header, rows: parsed.rows };
}
