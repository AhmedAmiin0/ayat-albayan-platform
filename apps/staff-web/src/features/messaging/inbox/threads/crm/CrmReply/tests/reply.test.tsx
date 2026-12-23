import type { Permission } from '@ab/catalog';
import type { CrmInboxPreviewRole } from '@ab/shared';
import { aNote, aTeamPerson } from '@ab/shared/testing';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { CrmReply } from '@/features/messaging/inbox/threads/crm/CrmReply';
import { ADMIN_KEYS, renderCrm } from '@/features/messaging/inbox/threads/crm/testing/crm-harness';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const PHONE = '+966598917071';
const ID = 'c1000000-0000-4000-8000-000000000001';
const REPLY = 'today-composer';
const N = t.crm.inbox.notes;
const HIND = { id: 'b1000000-0000-4000-8000-000000000003', name: 'هند' };

interface Show {
  keys: Permission[];
  on?: boolean;
  preview?: CrmInboxPreviewRole;
}

function show({ keys, on = true, preview }: Show) {
  mockApi.answer('GET', '/crm/inbox/team', {
    people: [aTeamPerson().as(HIND).build()],
    unassigned: 0,
    oldest_unanswered_at: null,
    server_now: '2026-12-18T08:00:00.000Z',
  });
  const opened = { thread: PHONE, id: ID, serverNow: '2026-12-18T08:00:00.000Z' };
  const scope = on ? { opened, preview } : undefined;
  renderCrm(<CrmReply phone={PHONE} reply={<p>{REPLY}</p>} />, { role: 'admin', keys, on, scope });
}

const noteTab = () => screen.getByRole('tab', { name: N.label });

afterEach(() => mockApi.reset());

describe("the composer's «ملاحظة داخلية» tab", () => {
  it("with inbox.notes: «رد على العميل» first, today's reply box under it", () => {
    show({ keys: ADMIN_KEYS });
    expect(screen.getByRole('tab', { name: t.crm.inbox.composer.label })).toBeTruthy();
    expect(noteTab()).toBeTruthy();
    expect(screen.getByText(REPLY)).toBeTruthy();
  });

  it('a chat opened from a link gets the tab; its reply box stays the same element', async () => {
    mockApi.answer('GET', `/threads/${encodeURIComponent(PHONE)}/conversation`, {
      conversation_id: ID,
      server_now: '2026-12-18T08:00:00.000Z',
    });
    const reply = <p>{REPLY}</p>;
    renderCrm(<CrmReply phone={PHONE} reply={reply} />, { role: 'admin', keys: ADMIN_KEYS });
    const box = screen.getByText(REPLY);
    expect(screen.queryByRole('tab', { name: N.label })).toBeNull();
    expect(await screen.findByRole('tab', { name: N.label })).toBeTruthy();
    expect(screen.getByText(REPLY)).toBe(box);
  });

  it('a note is written, saved with «حفظ الملاحظة» and never sent', async () => {
    mockApi.onWrite(() => aNote().saying('موعد المغرب').build());
    show({ keys: ADMIN_KEYS });
    fireEvent.click(noteTab());
    expect(screen.getByText(N.hidden)).toBeTruthy();
    const box = screen.getByRole('textbox', { name: N.label });
    fireEvent.change(box, { target: { value: 'موعد المغرب' } });
    fireEvent.click(screen.getByRole('button', { name: N.save }));
    await waitFor(() => expect(mockApi.writes()).toHaveLength(1));
    expect(mockApi.writes()[0]).toMatchObject({
      method: 'POST',
      path: `/crm/inbox/conversations/${ID}/notes`,
      body: { body: 'موعد المغرب', mentions: [] },
    });
    await waitFor(() => expect((box as HTMLTextAreaElement).value).toBe(''));
  });

  it('@ picks a colleague from the team: the name goes in the text, the id in mentions', async () => {
    mockApi.onWrite(() => aNote().build());
    show({ keys: ADMIN_KEYS });
    fireEvent.click(noteTab());
    const pick = await screen.findByRole('combobox', { name: t.crm.inbox.screen.mention });
    await screen.findByRole('option', { name: HIND.name });
    fireEvent.change(pick, { target: { value: HIND.id } });
    const box = screen.getByRole<HTMLTextAreaElement>('textbox', { name: N.label });
    expect(box.value).toBe(`@${HIND.name} `);
    fireEvent.click(screen.getByRole('button', { name: N.save }));
    await waitFor(() =>
      expect(mockApi.writes()[0]?.body).toEqual({ body: `@${HIND.name}`, mentions: [HIND.id] }),
    );
  });

  it('without inbox.notes, or with the section off, the reply box is as today', () => {
    show({ keys: ['inbox.read'] });
    expect(screen.queryByRole('tab', { name: N.label })).toBeNull();
    expect(screen.getByText(REPLY)).toBeTruthy();
    mockApi.reset();
    show({ keys: ADMIN_KEYS, on: false });
    expect(screen.queryAllByRole('tab', { name: N.label })).toHaveLength(0);
    expect(mockApi.requests()).toEqual([]);
  });

  it('in preview there is no reply box at all, only «معاينة كما يراها …»', () => {
    show({ keys: ADMIN_KEYS, preview: 'teacher' });
    expect(screen.queryByText(REPLY)).toBeNull();
    expect(screen.getByText(/معاينة كما يراها المعلم/)).toBeTruthy();
    expect(mockApi.writes()).toEqual([]);
  });
});
