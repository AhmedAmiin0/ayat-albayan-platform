import { ar, expect, test } from '../../support/core/fixtures';
import { freshDigits, setSetting } from '../../support/core/messages';
import { stubReset } from '../../support/core/wa-stub';
import { chatState } from '../../support/messaging/crm-inbox/ui';
import { stubInboundAnswerable } from '../../support/messaging/wa-lines';

// docs/77-crm-inbox-plan Task 6: with crm_inbox_enabled on, the admin's inbox shows the role's
// tabs and the team strip; a new chat waits under the unassigned tab, the admin claims it, keeps an
// internal note on it (never sent) and closes it. Auto-assign stays off so the chat waits.

const W = ar.crm.inbox;
const WAIT = { timeout: 30_000, intervals: [500, 1_000, 2_000] };

test.describe('crm inbox (crm_inbox_enabled on)', () => {
  test.beforeEach(async () => {
    test.skip(test.info().project.name !== 'desktop', 'one run: the switch is academy-wide');
    await stubReset();
    await setSetting('sales_auto_assign', false);
    await setSetting('crm_inbox_enabled', true);
  });
  test.afterEach(async () => {
    await setSetting('crm_inbox_enabled', false);
    await setSetting('sales_auto_assign', true);
  });

  test('admin tabs → claim → internal note → close', async ({ asRole }) => {
    test.setTimeout(120_000);
    const digits = freshDigits();
    const phone = `+${digits}`;
    const family = `أم يوسف ${digits.slice(-4)}`;
    const hello = 'السلام عليكم، هل يمكن تغيير موعد الحلقة؟';
    expect((await stubInboundAnswerable({ from: digits, name: family, text: hello })).status).toBe(
      200,
    );
    await expect.poll(async () => (await chatState(phone))?.status, WAIT).toBe('pending');

    const admin = await asRole('admin');
    await admin.goto('/admin/inbox');
    const tabs = admin.getByRole('tablist', { name: W.actions.assignTitle });
    await expect(tabs.getByRole('tab')).toHaveText([W.tabs.all, W.tabs.unassigned, W.tabs.mine], {
      timeout: 30_000,
    });
    await expect(admin.getByRole('region', { name: W.team.title })).toBeVisible();

    await tabs.getByRole('tab', { name: W.tabs.unassigned }).click();
    const list = admin.getByRole('list', { name: W.screen.listLabel });
    await list.getByRole('link', { name: new RegExp(family) }).click();
    await expect(admin.getByRole('log', { name: ar.messages.log })).toContainText(hello);

    const bar = admin.getByRole('group', { name: W.actions.assignTitle });
    await expect(bar).toContainText(W.status.pending);
    await bar.getByRole('button', { name: W.actions.claim }).click();
    await expect(bar).toContainText(W.actions.assignedToMe);
    await expect.poll(async () => (await chatState(phone))?.assignee_id, WAIT).not.toBeNull();

    const note = `الأم تفضّل معلمة ${digits.slice(-4)}`;
    await admin.getByRole('tab', { name: W.notes.label }).click();
    await admin.getByRole('textbox', { name: W.notes.label }).fill(note);
    await admin.getByRole('button', { name: W.notes.save }).click();
    await expect(admin.getByRole('log', { name: ar.messages.log })).toContainText(note);
    await expect.poll(async () => (await chatState(phone))?.notes, WAIT).toBe(1);

    await bar.getByRole('button', { name: W.actions.close }).click();
    await expect(bar).toContainText(W.status.closed);
    await expect(bar.getByRole('button', { name: W.actions.reopen })).toBeVisible();
    await expect.poll(async () => (await chatState(phone))?.status, WAIT).toBe('closed');

    // The same chat from a link, not from the list: its bar and its note are there too.
    await admin.goto(`/admin/inbox?phone=${encodeURIComponent(phone)}`);
    await expect(bar).toContainText(W.status.closed, { timeout: 30_000 });
    await expect(admin.getByRole('log', { name: ar.messages.log })).toContainText(note);
  });
});
