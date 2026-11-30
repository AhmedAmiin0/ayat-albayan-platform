import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { counted } from '@ab/core';
import { t } from '@ab/web-kit';
import { home, kid, portalApi, type Answers, renderPortal } from '@ab/web-kit/testing';
import { PortalHome } from '@/features/people/portal/PortalHome/PortalHome';
import { byPath, mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const ON: Answers = { settings: { family_chat_enabled: true }, unread: { unread: 3 } };
const self = home({ kind: 'student', students: [kid({ contact_is_self: true })] });
const child = home({ kind: 'student', students: [kid()] });

async function tabsOf(answers: Answers): Promise<(string | null)[]> {
  mockApi.onRead(byPath(portalApi(answers)));
  renderPortal(<PortalHome />);
  await screen.findByRole('tab', { name: t.portal.upcomingTab });
  await vi.waitFor(() =>
    expect(mockApi.reads()).toContainEqual({ method: 'GET', path: '/settings/public' }),
  );
  return screen.getAllByRole('tab').map((x) => x.textContent);
}

/** The count is a badge with a spoken name, never «(3)» joined into the word (UX-R2-79). */
async function expectUnreadBadge() {
  const tab = await screen.findByRole('tab', {
    name: counted(t.studentChannel.portalTabUnread, 3),
  });
  expect(tab.textContent).toBe(`${t.studentChannel.portalTab}3`);
}

// docs/50 §2: the chat for every family login, a child's too, while family_chat_enabled is on.
describe('PortalHome: the teacher chat tab', () => {
  afterEach(() => mockApi.reset('read'));

  it('setting off (its default): no chat tab and no channel read, even for an adult', async () => {
    expect(await tabsOf({ me: self })).not.toContain(t.studentChannel.portalTab);
    expect(mockApi.reads()).not.toContainEqual({
      method: 'GET',
      path: expect.stringContaining('/channel/'),
    });
  });

  it('setting on: the adult who is their own contact gets it, with the unread count', async () => {
    await tabsOf({ ...ON, me: self });
    await expectUnreadBadge();
  });

  it('setting on: a child’s own login chats too (owner 2026-11-16)', async () => {
    await tabsOf({ ...ON, me: child });
    await expectUnreadBadge();
  });
});
