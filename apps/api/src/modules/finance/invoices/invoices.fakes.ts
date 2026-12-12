// Test doubles (not shipped behaviour): invoice rows as PostgREST returns them, on fakeDb.
import { vi } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import type { StorageService } from '@/common/storage/storage.service';
import { InvoicesRepo } from './invoices.repo';
import { InvoicesService } from './invoices.service';

const student = (id: string, guardian: string) => ({
  student: { id, name: `name-${id}`, code: `AB-${id}`, guardian_id: guardian },
});

/** A group rule of two families: g1 has s1 and s2, g2 has s3. */
const groupStudents = [student('s1', 'g1'), student('s2', 'g1'), student('s3', 'g2')];

type Guardian = string | null;

export const fetchedInvoice = (id: string, guardian: Guardian, ruleInvoices: Guardian[]) => ({
  id,
  rule_id: 'r1',
  kind: 'package',
  guardian_id: guardian,
  storage_path: `r/${id}.png`,
  mime: 'image/png',
  size_bytes: 9,
  source: 'upload',
  created_at: '2026-12-01T09:00:00Z',
  rule: {
    schedule_rule_students: groupStudents,
    invoices: ruleInvoices.map((g) => ({ guardian_id: g })),
  },
});

/** The first family's receipt (guardian_id null) and the second family's (g2) on one rule. */
export const familyInvoices = () => [
  fetchedInvoice('I1', null, [null, 'g2']),
  fetchedInvoice('I2', 'g2', [null, 'g2']),
];

/** An InvoicesService over the real repo, each table answering its queued results in order. */
export function invoicesOver(results: Parameters<typeof fakeDb>[0]) {
  const signedDownload = vi.fn().mockResolvedValue({ signed_url: 'u' });
  const storage = { signedDownload } as unknown as StorageService;
  const repo = new InvoicesRepo(fakeDb(results).db);
  return { service: new InvoicesService(repo, storage), signedDownload };
}
