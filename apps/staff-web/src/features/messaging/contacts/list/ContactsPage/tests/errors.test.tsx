import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { ApiError, t } from '@ab/web-kit';
import { answerList } from '@/features/messaging/contacts/testing/contacts-api';
import { renderContacts } from '@/features/messaging/contacts/testing/contacts-harness';
import { aRow, aTag, aView } from '@/features/messaging/contacts/testing/contacts-fixture';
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
const B = t.crm.contacts.web.bulk;
const E = t.crm.contacts.common.errors;

const pick = (n: number) =>
  fireEvent.click(
    screen.getByRole('checkbox', { name: L.selectRow.replace('{name}', `جهة ${n}`) }),
  );

async function pickTwo() {
  answerList(mockApi, { rows: [aRow(1), aRow(2)], tags: [aTag(1)] });
  renderContacts(<ContactsHost base="admin" />);
  await screen.findByText('جهة 1');
  pick(1);
  pick(2);
}

describe('every list action shows its error', () => {
  it('a failed bulk tag shows the failure in the alert; a new attempt clears it', async () => {
    mockApi.onWrite(() => Promise.reject(new ApiError(500)));
    await pickTwo();
    fireEvent.click(screen.getByRole('button', { name: B.addTag }));
    fireEvent.change(await screen.findByRole('combobox', { name: B.pickTag }), {
      target: { value: aTag(1).id },
    });
    fireEvent.click(screen.getByRole('button', { name: B.apply }));
    expect(await screen.findByText(E.failed)).toBeTruthy();
    mockApi.reset('write');
    mockApi.answer('POST', '/crm/contacts/bulk/tag', { done: [aRow(1).id], skipped: [] });
    fireEvent.click(screen.getByRole('button', { name: B.apply }));
    await waitFor(() => expect(screen.queryByText(E.failed)).toBeNull());
  });

  it('a failed merge says so inside its dialog', async () => {
    mockApi.onWrite(() => Promise.reject(new TypeError('Failed to fetch')));
    await pickTwo();
    fireEvent.click(screen.getByRole('button', { name: B.merge }));
    const dialog = await screen.findByRole('dialog', { name: B.mergeTitle });
    fireEvent.click(within(dialog).getByRole('button', { name: B.mergeConfirm }));
    expect(await within(dialog).findByText(E.failed)).toBeTruthy();
  });

  it('a skipped contact owned by a colleague names that reason', async () => {
    mockApi.answer('POST', '/crm/contacts/bulk/assign', {
      done: [aRow(1).id],
      skipped: [{ id: aRow(2).id, reason: 'owned' }],
    });
    await pickTwo();
    fireEvent.click(screen.getByRole('button', { name: B.assign }));
    const select = await screen.findByRole('combobox', { name: B.pickPerson });
    fireEvent.change(select, {
      target: { value: within(select).getAllByRole('option')[1]?.getAttribute('value') },
    });
    fireEvent.click(screen.getByRole('button', { name: B.apply }));
    expect(await screen.findByText(`جهة 2: ${t.crm.contacts.common.skip.owned}`)).toBeTruthy();
  });

  it('a failed view delete says so inside its dialog', async () => {
    answerList(mockApi, { rows: [aRow(1)], views: [aView(1)] });
    mockApi.onWrite(() => Promise.reject(new ApiError(500)));
    renderContacts(<ContactsHost base="admin" initial={{ view: 'leads', saved: aView(1).id }} />);
    fireEvent.click(
      await screen.findByRole('button', { name: L.viewActions.replace('{name}', aView(1).name) }),
    );
    fireEvent.click(await screen.findByRole('menuitem', { name: L.deleteView }));
    const dialog = await screen.findByRole('dialog', { name: L.deleteView });
    fireEvent.click(within(dialog).getByRole('button', { name: t.common.delete }));
    expect(await within(dialog).findByText(E.failed)).toBeTruthy();
  });
});
