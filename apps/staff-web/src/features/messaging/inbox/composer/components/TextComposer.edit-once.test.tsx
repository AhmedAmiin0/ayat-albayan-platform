import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { clearTabMemories } from '@/features/messaging/inbox/shared/tab-memory';
import { sentRow, uid } from '@/features/messaging/inbox/testing/sent-fixture';
import {
  box,
  editBar,
  openMenu,
  OWN,
  pickEdit,
  showChat,
} from '@/features/messaging/inbox/testing/correction-harness';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

// Review of PR #694, round 3: a correction is never corrected again (staff correct the original
// once more), and a text that is only the prefix has nothing to send.
const FIRST_FIX = sentRow({
  id: uid('fix1'),
  status: 'sent',
  body: 'تصحيح: The lesson is at six',
  replyable: true,
  sent_by_id: OWN.sent_by_id,
  corrects_id: OWN.id,
  created_at: '2026-10-01T10:00:00Z',
});
const send = () => screen.getByRole('button', { name: t.crm.inbox.composer.send });
const editItems = () => screen.queryAllByRole('button', { name: t.inbox.correction.action });

afterEach(() => {
  mockApi.reset('write');
  clearTabMemories();
});

describe('«تعديل» once per message', () => {
  it('a correction’s menu has no «تعديل»; the greyed original keeps it', () => {
    showChat([OWN, FIRST_FIX]);
    const menus = screen.getAllByRole('button', { name: t.inbox.reply.menu });
    fireEvent.click(menus[menus.length - 1] ?? send());
    expect(editItems().filter((b) => b.getAttribute('aria-disabled') === null)).toEqual([]);
  });

  it('a second correction of the original goes once and is reported sent', async () => {
    const second = {
      ...FIRST_FIX,
      id: uid('fix2'),
      sent_by_id: null,
      body: 'تصحيح: The lesson is at seven',
    };
    mockApi.onWrite(() => ({ ...second, replayed: false, same_request: false }));
    showChat([OWN, FIRST_FIX]);
    const menus = screen.getAllByRole('button', { name: t.inbox.reply.menu });
    fireEvent.click(menus[0] ?? send());
    fireEvent.click(editItems()[0] ?? send());
    fireEvent.change(box(), { target: { value: 'The lesson is at seven' } });
    fireEvent.click(send());
    await waitFor(() => expect(editBar()).toBeNull());
    expect(mockApi.writes()).toHaveLength(1);
    expect(
      mockApi.writes().map((r): [string, string, unknown] => [r.method, r.path, r.body])[0]?.[2],
    ).toMatchObject({ correctsId: OWN.id });
    expect(screen.queryByText(t.inbox.error.send_replayed)).toBeNull();
  });

  it('in edit mode a text that is only the prefix cannot be sent', () => {
    showChat();
    pickEdit();
    for (const bare of ['تصحيح:', ' تصحيح:  ', '   ']) {
      fireEvent.change(box(), { target: { value: bare } });
      expect(send().hasAttribute('disabled')).toBe(true);
    }
    fireEvent.change(box(), { target: { value: 'تصحيح: at six' } });
    expect(send().hasAttribute('disabled')).toBe(false);
  });
});

it('outside edit mode «تصحيح:» is a plain text', () => {
  showChat();
  openMenu();
  fireEvent.change(box(), { target: { value: 'تصحيح:' } });
  expect(send().hasAttribute('disabled')).toBe(false);
});
