import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { ContactsPage } from '@/features/messaging/contacts/list/ContactsPage';
import { answerList, crmCalls } from '@/features/messaging/contacts/testing/contacts-api';
import { renderContacts } from '@/features/messaging/contacts/testing/contacts-harness';
import { aRow, aTag } from '@/features/messaging/contacts/testing/contacts-fixture';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/contacts/testing/fake-link')).FakeLink,
  useNavigate: () => vi.fn(),
}));

afterEach(() => mockApi.reset());
describe('the one table', () => {
  it('masks numbers to the last four digits, labels type and stage, links the name', async () => {
    const lead = aRow(1, { phones: ['+966500000101'], channels: ['whatsapp', 'instagram'] });
    const family = aRow(2, {
      type: 'guardian',
      stage: 'student:active',
      student_code: 'AB-0042',
      tag_ids: [aTag(1).id],
      owner: { id: 'b1000000-0000-4000-8000-000000000003', name: 'هند' },
    });
    const plain = aRow(3, {
      type: 'contact',
      stage: null,
      phones: [],
      handles: [{ channel: 'instagram', handle: 'salma.q' }],
    });
    answerList(mockApi, { rows: [lead, family, plain], tags: [aTag(1)] });
    renderContacts(<ContactsPage base="admin" />);
    const row1 = (await screen.findByRole('link', { name: 'جهة 1' })).closest('tr');
    if (row1 === null) throw new Error('no row');
    expect(within(row1).getByText('+966 ••• 0101')).toBeTruthy();
    expect(row1.textContent).not.toContain('500000101');
    expect(within(row1).getByText(t.crm.contacts.common.type.lead)).toBeTruthy();
    expect(within(row1).getByText(t.enums.leadStatus.new)).toBeTruthy();
    expect(within(row1).getByText(t.crm.inbox.channel.instagram)).toBeTruthy();
    expect(within(row1).getByText(t.crm.contacts.common.noOwner)).toBeTruthy();
    const row2 = screen.getByRole('link', { name: 'جهة 2' }).closest('tr');
    expect(row2?.textContent).toContain(t.enums.studentStatus.active);
    expect(row2?.textContent).toContain('AB-0042');
    expect(row2?.textContent).toContain(aTag(1).name);
    expect(row2?.textContent).toContain('هند');
    const row3 = screen.getByRole('link', { name: 'جهة 3' }).closest('tr');
    expect(row3?.textContent).toContain(t.crm.contacts.common.type.contact);
    expect(row3?.textContent).toContain('@salma.q');
    expect(screen.getByRole('link', { name: 'جهة 1' }).getAttribute('href')).toBe(
      `/admin/contacts/${lead.id}`,
    );
    expect(crmCalls(mockApi)).toContainEqual(expect.stringContaining('/crm/contacts?view=all'));
  });

  it('the filter menus read the list with their value', async () => {
    answerList(mockApi, { rows: [], tags: [aTag(1)] });
    renderContacts(<ContactsPage base="admin" />);
    expect(await screen.findByText(t.crm.contacts.web.list.empty)).toBeTruthy();
    const F = t.crm.contacts.web.list.filter;
    fireEvent.change(screen.getByRole('combobox', { name: F.channel }), {
      target: { value: 'instagram' },
    });
    fireEvent.change(screen.getByRole('combobox', { name: F.stage }), {
      target: { value: 'lead:new' },
    });
    await waitFor(() =>
      expect(crmCalls(mockApi)).toContainEqual(
        expect.stringMatching(
          /channel=instagram.*stage=lead%3Anew|stage=lead%3Anew.*channel=instagram/,
        ),
      ),
    );
  });
});
