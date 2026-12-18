import { aNote } from '@ab/shared/testing';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { ChatActionsProvider } from '@/features/messaging/inbox/shared/ChatActionsProvider';
import { MessageLog } from '@/features/messaging/inbox/messages/components/MessageLog';
import { SelectionBar } from '@/features/messaging/inbox/messages/components/select';
import { PHONE, thread } from '@/features/messaging/inbox/testing/inbox-fixture';
import { CrmLogNotes } from '@/features/messaging/inbox/threads/crm';
import { ADMIN_KEYS, renderCrm } from '@/features/messaging/inbox/threads/crm/testing/crm-harness';
import { bar, FIRST, marks, SECOND, startSelecting } from './select-harness';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const ID = 'c1000000-0000-4000-8000-000000000001';
const NOTE = aNote().saying('الأم تفضّل معلمة').build();
const writeText = vi.fn();

function renderWithNote() {
  mockApi.answer('GET', `/crm/inbox/conversations/${ID}/notes`, {
    items: [{ ...NOTE, created_at: '2026-12-18T07:53:00Z' }],
  });
  const opened = { thread: PHONE, id: ID, serverNow: '2026-12-18T08:00:00Z' };
  renderCrm(
    <ChatActionsProvider thread={thread({ display_name: 'أم يوسف' })} enabled>
      <CrmLogNotes phone={PHONE}>
        <MessageLog
          phone={PHONE}
          messages={[FIRST, SECOND]}
          hasMore={false}
          loadingOlder={false}
          onOlder={vi.fn()}
          waitingKeys={new Set()}
        />
      </CrmLogNotes>
      <SelectionBar />
    </ChatActionsProvider>,
    { role: 'admin', keys: ADMIN_KEYS, scope: { opened } },
  );
}

beforeEach(() => {
  writeText.mockReset().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
});
afterEach(() => mockApi.reset());

describe('internal notes in the log are never selectable', () => {
  it('the note sits between the messages by time, labelled «ملاحظة داخلية»', async () => {
    renderWithNote();
    const note = (await screen.findByText(NOTE.body)).closest('li');
    expect(note?.textContent).toContain(`ملاحظة داخلية من ${NOTE.author.name}`);
    expect(note?.textContent).toContain(t.crm.inbox.notes.hidden);
    const order = screen.getAllByRole('listitem').map((li) => li.textContent);
    const at = (text: string) => order.findIndex((line) => line.includes(text));
    expect(at(FIRST.body ?? '')).toBeLessThan(at(NOTE.body));
    expect(at(NOTE.body)).toBeLessThan(at(SECOND.body ?? ''));
  });

  it('while selecting, only the messages get a mark and the copy leaves the note out', async () => {
    renderWithNote();
    const note = (await screen.findByText(NOTE.body)).closest('li') as HTMLElement;
    expect(within(note).queryByRole('button')).toBeNull();
    startSelecting();
    expect(marks()).toHaveLength(2);
    expect(within(note).queryByRole('button', { name: t.inbox.multi.pick })).toBeNull();
    fireEvent.click(marks()[1] as HTMLElement);
    fireEvent.click(bar().getByRole('button', { name: t.inbox.copy.action }));
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    expect(writeText.mock.calls[0]?.[0]).not.toContain(NOTE.body);
  });

  it('with the section off no note is asked or shown', async () => {
    renderCrm(
      <CrmLogNotes phone={PHONE}>
        <MessageLog
          phone={PHONE}
          messages={[FIRST]}
          hasMore={false}
          loadingOlder={false}
          onOlder={vi.fn()}
          waitingKeys={new Set()}
        />
      </CrmLogNotes>,
      { role: 'admin', keys: ADMIN_KEYS, on: false },
    );
    expect(await screen.findByText(FIRST.body ?? '')).toBeTruthy();
    expect(mockApi.requests().filter((r) => r.path.startsWith('/crm/'))).toEqual([]);
  });
});
