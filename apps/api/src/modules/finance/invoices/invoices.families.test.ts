import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { familyInvoices, fetchedInvoice, invoicesOver } from './invoices.fakes';
import { InvoicesRepo } from './invoices.repo';

// A group lesson of two families keeps one receipt per family (guardian_id null = the first).
const ids = (rows: { students: { id: string }[] }[]) =>
  rows.map((r) => r.students.map((s) => s.id));

describe('InvoicesRepo: each invoice lists only its own family', () => {
  it('the null row keeps the first family, the g2 row keeps g2 students', async () => {
    const { db } = fakeDb({ invoices: [{ data: familyInvoices() }] });
    expect(ids(await new InvoicesRepo(db).byRules(['r1']))).toEqual([['s1', 's2'], ['s3']]);
  });

  it('a rule with one invoice (before families) keeps every student', async () => {
    const { db } = fakeDb({ invoices: [{ data: fetchedInvoice('I0', null, [null]) }] });
    expect((await new InvoicesRepo(db).get('I0'))?.students.map((s) => s.id)).toEqual([
      's1',
      's2',
      's3',
    ]);
  });

  it('a family row with no student of that family lists nobody', async () => {
    const { db } = fakeDb({ invoices: [{ data: fetchedInvoice('I9', 'g9', [null, 'g9']) }] });
    expect((await new InvoicesRepo(db).get('I9'))?.students).toEqual([]);
  });

  it('never exposes a student guardian_id', async () => {
    const { db } = fakeDb({ invoices: [{ data: fetchedInvoice('I2', 'g2', [null, 'g2']) }] });
    expect((await new InvoicesRepo(db).get('I2'))?.students).toEqual([
      { id: 's3', name: 'name-s3', code: 'AB-s3' },
    ]);
  });
});

describe('InvoicesService by family', () => {
  it('list by student shows only that student family receipt', async () => {
    const rules = { data: [{ rule_id: 'r1' }] };
    const { service } = invoicesOver({
      schedule_rule_students: [rules, rules],
      invoices: [{ data: familyInvoices() }, { data: familyInvoices() }],
    });
    expect((await service.list({ studentId: 's3' })).map((i) => i.id)).toEqual(['I2']);
    expect((await service.list({ studentId: 's1' })).map((i) => i.id)).toEqual(['I1']);
  });

  it('list by rule still shows every family receipt', async () => {
    const { service } = invoicesOver({ invoices: [{ data: familyInvoices() }] });
    expect((await service.list({ ruleId: 'r1' })).map((i) => i.id)).toEqual(['I1', 'I2']);
  });

  it('download names the file after a student of the invoice own family', async () => {
    const { service, signedDownload } = invoicesOver({
      invoices: [{ data: fetchedInvoice('I2', 'g2', [null, 'g2']) }],
    });
    await service.download('I2');
    expect(signedDownload).toHaveBeenCalledWith(
      expect.objectContaining({ download: expect.stringMatching(/^AB-s3_/) }),
    );
  });
});
