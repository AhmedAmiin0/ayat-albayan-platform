import type { SaveNumberAnswer } from '@ab/shared';
import { ar, expect, test } from '../../support/core/fixtures';
import { freshDigits } from '../../support/core/messages';
import { USERS } from '../../support/core/users';
import { setMessaging, stubInbound, stubReset, stubSent } from '../../support/core/wa-stub';
import {
  auditActions,
  inboundFor,
  leadsByPhone,
  pushesLike,
  seedSentText,
} from '../../support/messaging/inbound';
import { outboundRows, pushesForProfile } from '../../support/messaging/inbox';
import { call, makeAssistant, tokenOf } from '../../support/sales/assistant-api';
import { signInSales } from '../../support/sales/sales-portal';

// R-LEAD-01: a chat the academy started has only our own message, so nobody is behind its number
// until staff save it. Real view, triggers and unique phone; sending is on, so a message that the
// save caused would leave to the stub.

const POLL = { timeout: 30_000, intervals: [500, 1_000, 2_000] };
const words = ar.inbox.saveNumber;

test.describe('inbox: staff save the number of a chat the academy started', () => {
  test.beforeEach(async () => {
    await stubReset();
    await setMessaging(true);
  });
  test.afterEach(async () => {
    await setMessaging(false);
  });

  test('one press makes one lead, hers and paused, sends nothing; its first message adds no lead', async ({
    browser,
  }) => {
    test.setTimeout(120_000);
    const me = await makeAssistant(`sn${test.info().project.name}`);
    const digits = freshDigits();
    const phone = `+${digits}`;
    await seedSentText({ phone, body: `السلام عليكم ${digits.slice(-4)}` });
    expect(await leadsByPhone(phone)).toEqual([]);

    const page = await signInSales(browser, me.email);
    await page.goto(`/sales/inbox?phone=${encodeURIComponent(phone)}`);
    const save = page.getByRole('button', { name: words.action, exact: true });
    await save.click({ timeout: 30_000 });
    await expect(page.getByText(words.done)).toBeVisible();
    // Offered for a lead only, so the chat was read again and this is not the button still saving.
    const register = page.getByRole('button', { name: ar.inbox.registerNew, exact: true });
    await expect(register).toBeVisible();
    await expect(save).toHaveCount(0);

    const saved = await leadsByPhone(phone);
    expect(saved).toEqual([
      expect.objectContaining({
        name: null,
        status: 'new',
        source: 'whatsapp_direct',
        assigned_to: me.id,
        follow_up_paused: true,
        follow_up_paused_by: 'admin',
      }),
    ]);
    const leadId = saved[0]?.id ?? '';
    const newLeadPushes = () => pushesLike({ kind: 'new_lead', prefix: leadId });
    expect(await auditActions(leadId)).toEqual(['saved_from_chat']);
    expect(await newLeadPushes()).toEqual([]);

    const name = `أم عمر ${digits.slice(-4)}`;
    const hello = 'وعليكم السلام، أريد معرفة المواعيد';
    expect((await stubInbound({ from: digits, name, text: hello })).status).toBe(200);
    // Her own alert is written last: after it, a second lead or a new-lead push would be there.
    const alerts = () => pushesForProfile({ profileId: me.id, kind: 'new_message', phone });
    await expect.poll(alerts, POLL).toBe(1);
    expect(await inboundFor(phone)).toEqual([
      expect.objectContaining({ body: hello, lead_id: leadId }),
    ]);
    expect(await leadsByPhone(phone)).toEqual([
      expect.objectContaining({ id: leadId, name, assigned_to: me.id, follow_up_paused: true }),
    ]);
    expect(await newLeadPushes()).toEqual([]);

    // Only the seeded message ever went out to the number, before and after it wrote.
    expect(await outboundRows(phone)).toHaveLength(1);
    expect((await stubSent()).filter((m) => m.to === digits)).toEqual([]);
  });

  test('the admin and sales save it at the same moment: one lead, made once', async ({
    request,
  }) => {
    const me = await makeAssistant(`sr${test.info().project.name}`);
    const admin = await tokenOf(USERS.admin.email, USERS.admin.password);
    const phone = `+${freshDigits()}`;
    await seedSentText({ phone, body: 'السلام عليكم' });

    const path = `/threads/${encodeURIComponent(phone)}/lead`;
    const answers = await Promise.all(
      [admin, me.token].map((token) =>
        call<SaveNumberAnswer>(request, { token, method: 'POST', path }),
      ),
    );

    const leads = await leadsByPhone(phone);
    expect(leads).toEqual([
      expect.objectContaining({ status: 'new', source: 'whatsapp_direct', follow_up_paused: true }),
    ]);
    const leadId = leads[0]?.id ?? '';
    expect(answers.map((a) => [a.status, a.body.lead_id])).toEqual([
      [200, leadId],
      [200, leadId],
    ]);
    expect(answers.filter((a) => a.body.created)).toHaveLength(1);
    expect(await auditActions(leadId)).toEqual(['saved_from_chat']);
  });
});
