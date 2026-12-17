import { ar, expect, test } from '../../support/core/fixtures';
import { freshDigits } from '../../support/core/messages';
import { resetAbrar } from '../../support/core/schedule';
import { threadRefOf } from '../../support/core/thread-ref';
import { bubble, openThread } from '../../support/messaging/inbox';
import {
  addMessage, familyOf, hitPhones, messageHit, openMessageHits, searchChats, seedChat,
} from '../../support/messaging/message-search-ui';

// Message search (docs/37): jump 300 rows back in ONE anchored request; seeded in the DB.

const S = ar.inbox.chatSearch;

test.describe('inbox — message search (docs/37)', () => {
  test('a word from a message shows in «في نص الرسائل»; a tap opens the chat at that bubble', async ({ asRole }) => {
    test.setTimeout(120_000);
    const word = `zqglobal${freshDigits().slice(-5)}`;
    const chat = await seedChat({ label: 'بحث عام', count: 3, oldest: `موعد ${word} غدًا` });
    const page = await asRole('admin');
    await page.goto('/admin/inbox');
    await searchChats(page, word);
    await openMessageHits(page);
    const hitsTab = page.getByRole('tab', { name: ar.inbox.messageSearch.inMessages });
    await expect(hitsTab).toHaveAttribute('aria-selected', 'true');
    await messageHit(page, chat.name).click();
    await expect(page).toHaveURL(/msg=/);
    const log = page.getByRole('log', { name: ar.messages.log });
    await expect(bubble(log, word)).toBeInViewport({ timeout: 30_000 });
  });

  test('folded: مدرسه finds المدرسة', async ({ asRole }) => {
    const tag = `zqfold${freshDigits().slice(-5)}`;
    const chat = await seedChat({ label: 'بحث مطوي', count: 2, oldest: `المدرسة ${tag}` });
    const page = await asRole('admin');
    await page.goto('/admin/inbox');
    await searchChats(page, `مدرسه ${tag}`);
    await openMessageHits(page);
    await expect(messageHit(page, chat.name)).toBeVisible({ timeout: 30_000 });
  });

  test('a hit 300 messages back opens in one anchored request; «الانتقال إلى أحدث رسالة» returns', async ({ asRole }) => {
    test.setTimeout(150_000);
    const word = `zqdeep${freshDigits().slice(-5)}`;
    const chat = await seedChat({ label: 'بحث عميق', count: 300, oldest: `أقدم رسالة ${word}` });
    const newest = `أحدث رسالة ${word.slice(-5)}`;
    await addMessage(chat.phone, newest);
    const page = await asRole('admin');
    const log = await openThread(page, chat.name);
    await expect(bubble(log, newest)).toBeVisible({ timeout: 30_000 });
    const around: string[] = [];
    page.on('request', (r) => {
      if (r.url().includes('around=')) around.push(r.url());
    });
    await page.getByRole('button', { name: S.open }).first().click();
    await page.getByRole('searchbox', { name: S.label, exact: true }).fill(word);
    await expect(page.getByText(S.counter.replace('{n}', '1').replace('{m}', '1'))).toBeVisible({ timeout: 30_000 });
    await expect(bubble(log, word)).toBeInViewport({ timeout: 30_000 });
    expect(around).toHaveLength(1);
    await page.getByRole('button', { name: ar.inbox.jumpLatest }).click();
    await expect(bubble(log, newest)).toBeInViewport({ timeout: 30_000 });
  });

  test('a teacher never gets a hit from a chat outside her scope', async ({ asRole }) => {
    const abrar = await resetAbrar();
    const tag = freshDigits().slice(-5);
    const word = `zqscope${tag}`;
    const mine = await familyOf(abrar, tag);
    await addMessage(mine, `واجب ${word}`);
    const other = await seedChat({ label: 'خارج النطاق', count: 1, oldest: `واجب ${word}` });
    const teacher = await asRole('teacher');
    // A teacher's hit is keyed by the chat's thread ref; no phone reaches her (docs/71 Part 2).
    const hers = await hitPhones(teacher, word);
    expect(hers).toEqual([threadRefOf(mine)]);
    expect(hers.some((key) => key.includes('+'))).toBe(false);
    expect(await hitPhones(await asRole('admin'), word)).toEqual(expect.arrayContaining([mine, other.phone]));
  });
});
