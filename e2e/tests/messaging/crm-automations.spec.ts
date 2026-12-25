import { ar, expect, test } from '../../support/core/fixtures';
import { freshDigits, setSetting } from '../../support/core/messages';
import { stubReset } from '../../support/core/wa-stub';
import {
  anyNumberId,
  automationSends,
  automationsApi,
  runsOf,
} from '../../support/messaging/crm-automations/automations-api';
import { stubInboundAnswerable } from '../../support/messaging/wa-lines';

// docs/77-crm-automations-plan Task 12, WhatsApp stub only: a text on a tag start is refused at
// publish and the editor says why on its step; a message start sends one text through the slow
// lane, a repeated message sends nothing more, and the person's reply ends the run.

const W = ar.crm.automations;
const WAIT = { timeout: 90_000, intervals: [1_000, 2_000, 5_000] };
const TAG = 'e7000000-0000-4000-8000-000000000001';
const hello = { kind: 'send', key: 's1', message: { kind: 'text', text: 'أهلًا بك في الأكاديمية' } };
const later = { kind: 'send', key: 's2', message: { kind: 'text', text: 'هل لديك سؤال؟' } };
const pause = { kind: 'wait', key: 'w', span: { kind: 'minutes', minutes: 5 } };
const draftOf = (trigger: object, steps: object[], sender: string | null) => ({
  name: 'ترحيب',
  trigger,
  steps,
  once: true,
  include_families: false,
  sender_key: sender,
});

test.describe('crm automations (crm_automations_enabled on)', () => {
  test.beforeEach(async () => {
    test.skip(test.info().project.name !== 'desktop', 'one run: the switch is academy-wide');
    await stubReset();
    await setSetting('crm_automations_enabled', true);
  });
  test.afterEach(async () => {
    await setSetting('crm_automations_enabled', false);
  });

  test('a text on a tag start is refused at publish, on its step', async ({ asRole }) => {
    const admin = await asRole('admin');
    const made = await automationsApi(admin, { method: 'POST', path: '', data: { name: 'ترحيب' } });
    const id = String(made.body.id);
    const draft = draftOf({ kind: 'tag_added', tag_id: TAG }, [hello], await anyNumberId());
    const saved = await automationsApi(admin, {
      method: 'PUT',
      path: `/${id}/draft`,
      data: { version: 1, draft },
    });
    expect(saved.status).toBe(200);
    const refused = await automationsApi(admin, {
      method: 'POST',
      path: `/${id}/publish`,
      data: { version: 2 },
    });
    expect(refused.status).toBe(422);
    await admin.goto(`/admin/automations/${id}`);
    await expect(admin.getByText(W.problemsTitle)).toBeVisible({ timeout: 30_000 });
    await expect(admin.getByText(W.problems.text_outside_window).first()).toBeVisible();
    await expect(admin.getByRole('button', { name: W.publish })).toBeDisabled();
  });

  test('a message start sends once; a reply ends the run', async ({ asRole }) => {
    test.setTimeout(240_000);
    const sender = await anyNumberId();
    test.skip(sender === null, 'no WhatsApp number in this run');
    const digits = freshDigits();
    const phone = `+${digits}`;
    await stubInboundAnswerable({
      from: digits,
      name: `عميل ${digits.slice(-4)}`,
      text: 'السلام عليكم',
    });
    const admin = await asRole('admin');
    const made = await automationsApi(admin, { method: 'POST', path: '', data: { name: 'ترحيب' } });
    const id = String(made.body.id);
    const draft = draftOf(
      { kind: 'message', match: { kind: 'any' } },
      [hello, pause, later],
      sender,
    );
    await automationsApi(admin, {
      method: 'PUT',
      path: `/${id}/draft`,
      data: { version: 1, draft },
    });
    expect(
      (
        await automationsApi(admin, {
          method: 'POST',
          path: `/${id}/publish`,
          data: { version: 2 },
        })
      ).status,
    ).toBe(201);
    const on = await automationsApi(admin, {
      method: 'POST',
      path: `/${id}/state`,
      data: { from: 'off', to: 'on', version: 3 },
    });
    expect(on.status).toBe(200);

    await stubInboundAnswerable({
      from: digits,
      name: `عميل ${digits.slice(-4)}`,
      text: 'أريد الاشتراك',
    });
    await expect.poll(async () => (await automationSends(phone)).length, WAIT).toBe(1);
    await expect
      .poll(async () => (await runsOf(id)).map((r) => r.state), WAIT)
      .toEqual(['waiting']);

    await stubInboundAnswerable({ from: digits, name: `عميل ${digits.slice(-4)}`, text: 'شكرًا' });
    await expect
      .poll(async () => (await runsOf(id)).map((r) => r.end_reason), WAIT)
      .toEqual(['replied']);
    expect((await automationSends(phone)).length).toBe(1);
  });
});
