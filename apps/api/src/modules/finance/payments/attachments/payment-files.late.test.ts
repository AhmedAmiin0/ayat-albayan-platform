import { PAYMENT_ATTACHMENTS_MAX } from '@ab/money';
import { describe, expect, it } from 'vitest';
import type { PaymentAttachments } from './payment-attachments.service';
import { PaymentFiles } from './payment-files';
import type { ReceiptsService } from './receipts.service';

const SUB = '11111111-1111-4111-8111-111111111111';
const BANK = { id: 'p1', subscription_id: SUB, method: 'bank' as const };
const path = (n: number) => `${SUB}/f${n}.jpg`;

function files(stored: string[]) {
  const saves: string[][] = [];
  const attachments = {
    paths: () => Promise.resolve(stored),
    check: (i: { paths: string[] }) => Promise.resolve(i.paths.map((p) => ({ path: p }))),
    save: (_id: string, f: { path: string }[]) =>
      Promise.resolve(void saves.push(f.map((x) => x.path))),
  } as unknown as PaymentAttachments;
  return { files: new PaymentFiles({} as ReceiptsService, attachments), saves };
}

describe('PaymentFiles.saveLate edges', () => {
  it('saves only the paths not stored yet, once each', async () => {
    const { files: f, saves } = files([path(1)]);
    await f.saveLate(BANK, { subscriptionId: SUB, attachments: [path(1), path(2), path(2)] }, 'a');
    expect(saves).toEqual([[path(2)]]);
  });

  it("drops a cash row's files and another package's files", async () => {
    const { files: f, saves } = files([]);
    await f.saveLate(
      { ...BANK, method: 'cash' },
      { subscriptionId: SUB, attachments: [path(1)] },
      'a',
    );
    await f.saveLate(BANK, { subscriptionId: 'other', attachments: [path(1)] }, 'a');
    expect(saves).toEqual([]);
  });

  it('cuts the new paths to the room left under the limit', async () => {
    const stored = Array.from({ length: PAYMENT_ATTACHMENTS_MAX - 1 }, (_, i) => path(100 + i));
    const { files: f, saves } = files(stored);
    await f.saveLate(BANK, { subscriptionId: SUB, attachments: [path(1), path(2)] }, 'a');
    expect(saves).toEqual([[path(1)]]);
  });

  it('with no room left it still saves an empty list', async () => {
    const stored = Array.from({ length: PAYMENT_ATTACHMENTS_MAX }, (_, i) => path(100 + i));
    const { files: f, saves } = files(stored);
    await f.saveLate(BANK, { subscriptionId: SUB, attachments: [path(1)] }, 'a');
    expect(saves).toEqual([[]]);
  });

  it('a failing read is logged, never thrown', async () => {
    const attachments = {
      paths: () => Promise.reject(new Error('down')),
    } as unknown as PaymentAttachments;
    const f = new PaymentFiles({} as ReceiptsService, attachments);
    await expect(
      f.saveLate(BANK, { subscriptionId: SUB, attachments: [path(1)] }, 'a'),
    ).resolves.toBeUndefined();
  });
});
