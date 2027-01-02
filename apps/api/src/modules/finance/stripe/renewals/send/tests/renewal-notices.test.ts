import { chatNoticeData, renewalWhySchema } from '@ab/shared';
import { describe, expect, it, vi } from 'vitest';
import type { PushService } from '@/common/push/push.service';
import { type RenewalMessagesRepo, RenewalNotices } from '@/modules/finance/stripe/renewals/send';
import type { RenewalsRepo } from '@/modules/finance/stripe/renewals/store';
import {
  CHILD,
  FINISHED_ID,
  PHONE,
  renewalFacts,
  renewalRow,
} from '@/modules/finance/stripe/testing/renewal.fakes';
import { STUDENT_ID } from '@/modules/finance/subscriptions/money/tests/money.fakes';

const row = renewalRow();
const facts = renewalFacts();

function setup() {
  const log: string[] = [];
  const notifySales = vi.fn(async (..._notice: unknown[]) => void log.push('notice'));
  const owners = vi.fn(async () => ['her-profile']);
  const told = vi.fn(async () => void log.push('told'));
  const notices = new RenewalNotices(
    { notifySales } as unknown as PushService,
    { owners } as unknown as RenewalMessagesRepo,
    { told } as unknown as RenewalsRepo,
  );
  return { notices, notifySales, owners, told, log };
}

describe('RenewalNotices.tell', () => {
  it('tells who owns the student, once per package and reason, and leads to the chat', async () => {
    const w = setup();
    await w.notices.tell(row, facts, 'sent_file');
    expect(w.owners).toHaveBeenCalledWith(STUDENT_ID);
    expect(w.notifySales).toHaveBeenCalledWith(
      'payment_due',
      {
        subject: `package_renewal:${FINISHED_ID}:sent_file`,
        title: 'تجديد يحتاج إلى متابعتك',
        vars: {
          student: CHILD,
          left: 'أرسلت الأسرة صورة أو ملفًا قد يكون إيصال دفع. راجع المحادثة، وسجّل الدفعة إن وصلت',
        },
        data: chatNoticeData(STUDENT_ID, PHONE),
      },
      ['her-profile'],
    );
  });

  it('keeps the reason on the row after the notice, so a stop in between tells her again', async () => {
    const w = setup();
    await w.notices.tell(row, facts, 'price');
    expect(w.told).toHaveBeenCalledWith(FINISHED_ID, 'price');
    expect(w.log).toEqual(['notice', 'told']);
  });

  it('a family nobody owns: PushService tells every assistant', async () => {
    const w = setup();
    w.owners.mockResolvedValue([]);
    await w.notices.tell(row, facts, 'no_answer');
    expect(w.notifySales).toHaveBeenCalledWith('payment_due', expect.anything(), []);
  });

  it('a family without a number: the notice leads to the student', async () => {
    const w = setup();
    const guardian = { ...facts.guardian, phones: [] };
    await w.notices.tell(row, { ...facts, guardian }, 'not_ready');
    const [, notice] = w.notifySales.mock.calls[0] ?? [];
    expect(notice).toMatchObject({ data: { studentId: STUDENT_ID } });
    expect(notice).not.toMatchObject({ data: { phone: expect.anything() } });
  });

  it.each(renewalWhySchema.options)('%s has its own words, without a sum of money', async (why) => {
    const w = setup();
    await w.notices.tell(row, facts, why);
    const [, notice] = w.notifySales.mock.calls[0] ?? [];
    const { left } = (notice as { vars: { left: string } }).vars;
    expect(left.length).toBeGreaterThan(10);
    expect(left).not.toMatch(/\d/);
  });
});
