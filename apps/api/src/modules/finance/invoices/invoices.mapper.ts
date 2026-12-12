import type { InvoiceFetched, InvoiceRowOut, InvoiceStudent } from './invoices.types';

/**
 * Whose receipt a row is (R-PAY-03): a family row (guardian_id set) is that guardian's; the null
 * row is the first family's, i.e. every family without a receipt of its own on the rule, so a
 * rule booked before family receipts keeps all its students.
 */
function familyTest(r: InvoiceFetched): (guardian: string) => boolean {
  const others = new Set(
    (r.rule?.invoices ?? []).flatMap((i) => (i.guardian_id === null ? [] : [i.guardian_id])),
  );
  return r.guardian_id === null ? (g) => !others.has(g) : (g) => g === r.guardian_id;
}

function ownStudents(r: InvoiceFetched): InvoiceStudent[] {
  const inFamily = familyTest(r);
  return (r.rule?.schedule_rule_students ?? []).flatMap(({ student: s }) =>
    s && inFamily(s.guardian_id) ? [{ id: s.id, name: s.name, code: s.code ?? '' }] : [],
  );
}

/** A trial never has an invoice (check constraint), so a trial row cannot occur and is skipped. */
export function toRow(r: InvoiceFetched): InvoiceRowOut[] {
  if (r.kind === 'trial') return [];
  return [
    {
      id: r.id,
      rule_id: r.rule_id,
      kind: r.kind,
      storage_path: r.storage_path,
      mime: r.mime,
      size_bytes: r.size_bytes,
      source: r.source === 'whatsapp' ? 'whatsapp' : 'upload',
      created_at: r.created_at,
      students: ownStudents(r),
    },
  ];
}
