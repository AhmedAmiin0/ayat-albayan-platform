import { CRM_IMPORT_MAX_BYTES } from '@ab/shared';
import { t } from '@ab/mobile-kit';
import { fileProblem } from '@/inbox/leads/crm/contacts/ImportScreen/import-file';

const C = t.crm.contacts.common.errors;
const file = (name: string, size: number) => ({ name, size, base64: 'eA==' });

test('a CSV of a fitting size may go', () => {
  expect(fileProblem(file('leads.CSV', 10))).toBeNull();
  expect(fileProblem(file('leads.csv', CRM_IMPORT_MAX_BYTES))).toBeNull();
});

test('the ending, an empty file and the size limit are said before the upload', () => {
  expect(fileProblem(file('leads.xlsx', 10))).toBe(C.not_csv);
  expect(fileProblem(file('leads.csv', 0))).toBe(C.empty_file);
  expect(fileProblem(file('leads.csv', CRM_IMPORT_MAX_BYTES + 1))).toBe(C.file_too_large);
});
