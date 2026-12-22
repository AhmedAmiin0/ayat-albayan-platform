import { counted } from '@ab/core';
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { ContactsHost } from '@/features/messaging/contacts/testing/route-hosts';
import { answerList } from '@/features/messaging/contacts/testing/contacts-api';
import { ALL_KEYS, renderContacts } from '@/features/messaging/contacts/testing/contacts-harness';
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
const L = t.crm.contacts.web.list;
const B = t.crm.contacts.web.bulk;

async function pickTwo() {
  fireEvent.click(
    await screen.findByRole('checkbox', { name: L.selectRow.replace('{name}', 'جهة 1') }),
  );
  fireEvent.click(screen.getByRole('checkbox', { name: L.selectRow.replace('{name}', 'جهة 2') }));
}

describe('each action needs its key', () => {
  it('the admin sees every header and bulk action, and never «إرسال بث»', async () => {
    answerList(mockApi, { rows: [aRow(1), aRow(2)] });
    renderContacts(<ContactsHost base="admin" />);
    await pickTwo();
    expect(screen.getByText(counted(B.selected, 2))).toBeTruthy();
    for (const name of [L.import, L.tags, L.fields])
      expect(screen.getByRole('link', { name })).toBeTruthy();
    expect(screen.getByRole('button', { name: L.create })).toBeTruthy();
    for (const name of [B.addTag, B.removeTag, B.assign, B.addList, B.merge])
      expect(screen.getByRole('button', { name })).toBeTruthy();
    expect(screen.queryByText(/إرسال بث|بث/)).toBeNull();
  });

  it.each([
    ['contacts.import', L.import],
    ['tags.manage', L.tags],
    ['fields.manage', L.fields],
  ] as const)('without %s the header has no «%s»', async (key, name) => {
    answerList(mockApi, { rows: [aRow(1)] });
    renderContacts(<ContactsHost base="admin" />, { keys: ALL_KEYS.filter((k) => k !== key) });
    await screen.findByText('جهة 1');
    expect(screen.queryByRole('link', { name })).toBeNull();
  });

  it('without contacts.edit: no «جهة اتصال جديدة», no add or remove tag', async () => {
    answerList(mockApi, { rows: [aRow(1), aRow(2)] });
    renderContacts(<ContactsHost base="admin" />, {
      keys: ALL_KEYS.filter((k) => k !== 'contacts.edit'),
    });
    await pickTwo();
    expect(screen.queryByRole('button', { name: L.create })).toBeNull();
    expect(screen.queryByRole('button', { name: B.addTag })).toBeNull();
    expect(screen.queryByRole('button', { name: B.removeTag })).toBeNull();
  });

  it.each([
    [['inbox.assign', 'inbox.claim'], B.assign],
    [['inbox.lists'], B.addList],
    [['contacts.merge'], B.merge],
  ] as const)('without %j the bulk bar has no «%s»', async (keys, name) => {
    answerList(mockApi, { rows: [aRow(1), aRow(2)] });
    renderContacts(<ContactsHost base="admin" />, {
      keys: ALL_KEYS.filter((k) => !keys.some((key) => key === k)),
    });
    await pickTwo();
    expect(screen.queryByRole('button', { name })).toBeNull();
  });

  it('sales: no import, tags or fields pages (admin pages), the list itself stays', async () => {
    answerList(mockApi, { rows: [aRow(1)] });
    renderContacts(<ContactsHost base="sales" />, { role: 'sales' });
    expect((await screen.findByRole('link', { name: 'جهة 1' })).getAttribute('href')).toBe(
      `/sales/contacts/${aRow(1).id}`,
    );
    expect(screen.queryByRole('link', { name: L.import })).toBeNull();
  });
});
