import { CRM_BULK_MAX } from '@ab/shared';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { answerList, crmCalls } from '@/features/messaging/contacts/testing/contacts-api';
import { renderContacts } from '@/features/messaging/contacts/testing/contacts-harness';
import { aRow, NOW } from '@/features/messaging/contacts/testing/contacts-fixture';
import { ContactsHost } from '@/features/messaging/contacts/testing/route-hosts';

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

const pick = (n: number) =>
  fireEvent.click(
    screen.getByRole('checkbox', { name: L.selectRow.replace('{name}', `جهة ${n}`) }),
  );
const picked = (n: number) =>
  screen.getByRole<HTMLInputElement>('checkbox', {
    name: L.selectRow.replace('{name}', `جهة ${n}`),
  }).checked;

describe('the list remembers its state in the route', () => {
  it('typing is debounced into one search in the URL, and the first page starts again', async () => {
    const onSearch = vi.fn();
    answerList(mockApi, { rows: [aRow(1)] });
    renderContacts(<ContactsHost base="admin" initial={{ after: ['k2'] }} onSearch={onSearch} />);
    const box = await screen.findByRole('searchbox', { name: L.search });
    fireEvent.change(box, { target: { value: 'س' } });
    fireEvent.change(box, { target: { value: 'سل' } });
    fireEvent.change(box, { target: { value: 'سلمى' } });
    await waitFor(() => expect(onSearch).toHaveBeenCalledTimes(1));
    expect(onSearch).toHaveBeenCalledWith({ q: 'سلمى' });
  });

  it('opens on the filters, saved view and page the URL holds', async () => {
    answerList(mockApi, { rows: [aRow(1)] });
    renderContacts(<ContactsHost base="admin" initial={{ view: 'leads', after: ['k2'] }} />);
    await screen.findByText('جهة 1');
    expect(crmCalls(mockApi)).toContainEqual(expect.stringMatching(/view=leads.*cursor=k2/));
    expect(screen.getByRole('button', { name: t.common.prevPage }).hasAttribute('disabled')).toBe(
      false,
    );
  });

  it('the contact link carries the list, so its way back shows the same page', async () => {
    answerList(mockApi, { rows: [aRow(1)] });
    renderContacts(<ContactsHost base="admin" initial={{ view: 'leads' }} />);
    const link = await screen.findByRole('link', { name: 'جهة 1' });
    expect(decodeURI(link.getAttribute('href') ?? '')).toContain('list={"view":"leads"}');
  });

  it('«next» is off while the next page loads', async () => {
    let release: (v: unknown) => void = () => undefined;
    answerList(mockApi, { rows: null });
    mockApi.onRead((r) =>
      r.path.includes('cursor=k2')
        ? new Promise((done) => (release = done))
        : { items: [aRow(1)], next_cursor: 'k2', server_now: NOW },
    );
    renderContacts(<ContactsHost base="admin" />);
    await screen.findByText('جهة 1');
    fireEvent.click(screen.getByRole('button', { name: t.common.nextPage }));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: t.common.nextPage }).hasAttribute('disabled')).toBe(
        true,
      ),
    );
    release({ items: [aRow(2)], next_cursor: 'k3', server_now: NOW });
    await screen.findByText('جهة 2');
    expect(screen.getByRole('button', { name: t.common.nextPage }).hasAttribute('disabled')).toBe(
      false,
    );
  });
});

describe('picks stay', () => {
  it('a pick survives a search, so two duplicates found apart can be merged', async () => {
    answerList(mockApi, { rows: null });
    mockApi.onRead((r) => ({
      items: r.path.includes('q=') ? [aRow(2)] : [aRow(1)],
      next_cursor: null,
      server_now: NOW,
    }));
    renderContacts(<ContactsHost base="admin" />);
    await screen.findByText('جهة 1');
    pick(1);
    fireEvent.change(screen.getByRole('searchbox', { name: L.search }), {
      target: { value: 'جهة 2' },
    });
    await screen.findByText('جهة 2');
    pick(2);
    expect(screen.getByRole('button', { name: t.crm.contacts.web.bulk.merge })).toBeTruthy();
  });

  it('«select all» adds and removes only the rows on screen', async () => {
    answerList(mockApi, { rows: [aRow(1), aRow(2)] });
    renderContacts(<ContactsHost base="admin" />);
    await screen.findByText('جهة 1');
    pick(1);
    const all = screen.getByRole('checkbox', { name: L.columns.select });
    fireEvent.click(all);
    expect([picked(1), picked(2)]).toEqual([true, true]);
    fireEvent.click(all);
    expect([picked(1), picked(2)]).toEqual([false, false]);
  });

  it(`stops at ${CRM_BULK_MAX} picks and says so`, async () => {
    const rows = Array.from({ length: CRM_BULK_MAX + 1 }, (_, i) => aRow(i + 1));
    answerList(mockApi, { rows });
    renderContacts(<ContactsHost base="admin" />);
    await screen.findByText('جهة 1');
    fireEvent.click(screen.getByRole('checkbox', { name: L.columns.select }));
    expect(picked(CRM_BULK_MAX)).toBe(true);
    expect(picked(CRM_BULK_MAX + 1)).toBe(false);
    expect(
      screen.getByText(t.crm.contacts.web.bulk.max.replace('{n}', String(CRM_BULK_MAX))),
    ).toBeTruthy();
  });
});
