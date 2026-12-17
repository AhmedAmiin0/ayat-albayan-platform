import { describe, expect, it } from 'vitest';
import type { FxService } from '@/modules/finance/fx/fx.service';
import { fetchedInvoice, invoicesOver } from '@/modules/finance/invoices/invoices.fakes';
import { PaymentInputs } from './payment-inputs';
import type { PaymentFiles } from './attachments/payment-files';

// A group lesson of two families: g1 (s1, s2) pays with I1, g2 (s3) with I2.
function inputsFor(invoiceId: string) {
  const guardian = invoiceId === 'I2' ? 'g2' : null;
  const { service } = invoicesOver({
    invoices: [{ data: fetchedInvoice(invoiceId, guardian, [null, 'g2']) }],
  });
  return new PaymentInputs({} as FxService, service, {} as PaymentFiles);
}

const check = (invoiceId: string, studentId: string) =>
  inputsFor(invoiceId).checkInvoice(invoiceId, studentId);

describe('PaymentInputs.checkInvoice in a group of two families', () => {
  it('the second family receipt is not proof for a first family student', async () => {
    await expect(check('I2', 's1')).rejects.toMatchObject({
      response: { code: 'invoice_mismatch' },
    });
  });

  it('the second family receipt is proof for its own student', async () => {
    await expect(check('I2', 's3')).resolves.toBeUndefined();
  });

  it('the first family receipt is not proof for a second family student', async () => {
    await expect(check('I1', 's3')).rejects.toMatchObject({
      response: { code: 'invoice_mismatch' },
    });
  });

  it('the first family receipt is proof for each of its students', async () => {
    await expect(check('I1', 's2')).resolves.toBeUndefined();
  });
});
