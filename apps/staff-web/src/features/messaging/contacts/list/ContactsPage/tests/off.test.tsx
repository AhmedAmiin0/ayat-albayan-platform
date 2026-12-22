import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { ContactsHost } from '@/features/messaging/contacts/testing/route-hosts';
import { answerList, crmCalls } from '@/features/messaging/contacts/testing/contacts-api';
import { renderContacts } from '@/features/messaging/contacts/testing/contacts-harness';
import { aRow } from '@/features/messaging/contacts/testing/contacts-fixture';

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

describe('the contacts list behind crm_contacts_enabled', () => {
  it('off (the default): not found, and not one contacts request', async () => {
    answerList(mockApi, { rows: [aRow(1)] });
    renderContacts(<ContactsHost base="admin" />, { on: false });
    expect(await screen.findByText(t.common.notFound)).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
    expect(crmCalls(mockApi)).toEqual([]);
  });

  it('on without contacts.read: not found and nothing asked', async () => {
    answerList(mockApi, { rows: [aRow(1)] });
    renderContacts(<ContactsHost base="admin" />, { keys: ['inbox.read'] });
    expect(await screen.findByText(t.common.notFound)).toBeTruthy();
    expect(crmCalls(mockApi)).toEqual([]);
  });

  it('on with contacts.read: the title, the board subtitle and the table', async () => {
    answerList(mockApi, { rows: [aRow(1)] });
    renderContacts(<ContactsHost base="admin" />);
    expect(await screen.findByText('جهة 1')).toBeTruthy();
    expect(screen.getByText(t.crm.contacts.web.list.subtitle)).toBeTruthy();
    expect(screen.getByRole('table', { name: t.crm.contacts.common.title })).toBeTruthy();
  });
});
