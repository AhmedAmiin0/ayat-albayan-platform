import { counted } from '@ab/core';
import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { ContactsHost } from '@/features/messaging/contacts/testing/route-hosts';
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
const L = t.crm.contacts.web.list;
const B = t.crm.contacts.web.bulk;
const SKIP = t.crm.contacts.common.skip;

const pick = (n: number) =>
  fireEvent.click(
    screen.getByRole('checkbox', { name: L.selectRow.replace('{name}', `جهة ${n}`) }),
  );

async function showTwo() {
  answerList(mockApi, { rows: [aRow(1), aRow(2)], tags: [aTag(1)] });
  renderContacts(<ContactsHost base="admin" />);
  await screen.findByText('جهة 1');
  pick(1);
  pick(2);
}

describe('the bulk bar', () => {
  it('adds a tag: what was done and each contact left out with its reason', async () => {
    mockApi.answer('POST', '/crm/contacts/bulk/tag', {
      done: [aRow(1).id],
      skipped: [{ id: aRow(2).id, reason: 'not_found' }],
    });
    await showTwo();
    fireEvent.click(screen.getByRole('button', { name: B.addTag }));
    fireEvent.change(await screen.findByRole('combobox', { name: B.pickTag }), {
      target: { value: aTag(1).id },
    });
    fireEvent.click(screen.getByRole('button', { name: B.apply }));
    const result = await screen.findByRole('status', { name: B.resultTitle });
    expect(within(result).getByText(counted(B.done, 1))).toBeTruthy();
    expect(within(result).getByText(`جهة 2: ${SKIP.not_found}`)).toBeTruthy();
    expect(mockApi.writes()).toContainEqual(
      expect.objectContaining({
        path: '/crm/contacts/bulk/tag',
        body: { ids: [aRow(1).id, aRow(2).id], tag_id: aTag(1).id },
      }),
    );
  });

  it('merge needs exactly two picked and shows a refusal in plain words', async () => {
    mockApi.answer('POST', '/crm/contacts/merge', {
      done: [],
      skipped: [{ id: aRow(2).id, reason: 'two_guardians' }],
    });
    answerList(mockApi, { rows: [aRow(1), aRow(2)] });
    renderContacts(<ContactsHost base="admin" />);
    await screen.findByText('جهة 1');
    pick(1);
    expect(screen.queryByRole('button', { name: B.merge })).toBeNull();
    pick(2);
    fireEvent.click(screen.getByRole('button', { name: B.merge }));
    const dialog = await screen.findByRole('dialog', { name: B.mergeTitle });
    fireEvent.click(within(dialog).getByRole('radio', { name: /جهة 2/ }));
    fireEvent.click(within(dialog).getByRole('button', { name: B.mergeConfirm }));
    expect(
      await screen.findByText(B.mergeRefused.replace('{reason}', SKIP.two_guardians)),
    ).toBeTruthy();
    expect(mockApi.writes()).toContainEqual(
      expect.objectContaining({ body: { kept_id: aRow(2).id, merged_id: aRow(1).id } }),
    );
  });

  it('two teachers are refused with their own reason', async () => {
    mockApi.answer('POST', '/crm/contacts/merge', {
      done: [],
      skipped: [{ id: aRow(2).id, reason: 'two_teachers' }],
    });
    await showTwo();
    fireEvent.click(screen.getByRole('button', { name: B.merge }));
    const dialog = await screen.findByRole('dialog', { name: B.mergeTitle });
    fireEvent.click(within(dialog).getByRole('button', { name: B.mergeConfirm }));
    expect(
      await screen.findByText(B.mergeRefused.replace('{reason}', SKIP.two_teachers)),
    ).toBeTruthy();
  });

  it('assign offers «إليّ» and «بلا مسؤول» with the inbox off', async () => {
    mockApi.answer('POST', '/crm/contacts/bulk/assign', {
      done: [aRow(1).id, aRow(2).id],
      skipped: [],
    });
    await showTwo();
    fireEvent.click(screen.getByRole('button', { name: B.assign }));
    const select = await screen.findByRole('combobox', { name: B.pickPerson });
    expect(within(select).getByRole('option', { name: B.me })).toBeTruthy();
    fireEvent.change(select, { target: { value: 'nobody' } });
    fireEvent.click(screen.getByRole('button', { name: B.apply }));
    expect(await screen.findByText(counted(B.done, 2))).toBeTruthy();
    expect(mockApi.writes()).toContainEqual(
      expect.objectContaining({ body: { ids: [aRow(1).id, aRow(2).id], profile_id: null } }),
    );
    expect(crmCalls(mockApi)).not.toContainEqual(expect.stringContaining('/crm/inbox/'));
  });
});
