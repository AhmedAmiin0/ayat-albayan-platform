import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { answerList, crmCalls } from '@/features/messaging/contacts/testing/contacts-api';
import { renderContacts } from '@/features/messaging/contacts/testing/contacts-harness';
import { aField, aRow, aTag } from '@/features/messaging/contacts/testing/contacts-fixture';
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
const F = t.crm.contacts.web.list.filter;
const ME = 'e1000000-0000-4000-8000-000000000001';
const OTHER = { id: 'e1000000-0000-4000-8000-000000000002', name: 'هند' };
const menu = (label: string) => screen.findByRole('combobox', { name: label });
const options = (select: HTMLElement) =>
  within(select)
    .getAllByRole('option')
    .map((o) => o.textContent);

describe('the filter menus', () => {
  it('the owner filter reads the contacts people, «أنا» first, with the inbox off', async () => {
    answerList(mockApi, { rows: [aRow(1)] });
    mockApi.answer('GET', '/crm/contacts/people', {
      items: [{ id: ME, name: 'أنا نفسي' }, OTHER],
    });
    renderContacts(<ContactsHost base="admin" />);
    const owner = await menu(F.owner);
    await within(owner).findByRole('option', { name: OTHER.name });
    expect(options(owner)).toEqual([`${F.owner}: ${F.all}`, F.mine, OTHER.name]);
    expect(crmCalls(mockApi)).toContain('GET /crm/contacts/people');
    expect(crmCalls(mockApi)).not.toContainEqual(expect.stringContaining('/crm/inbox/'));
  });

  it('a stage names whose it is: a lead’s «جديد» and a student’s', async () => {
    answerList(mockApi, { rows: [aRow(1)] });
    renderContacts(<ContactsHost base="admin" />);
    const stage = await menu(F.stage);
    const lead = F.stageLead.replace('{stage}', t.enums.leadStatus.new);
    const student = F.stageStudent.replace('{stage}', t.enums.studentStatus.new);
    expect(options(stage)).toEqual(expect.arrayContaining([lead, student]));
  });

  it('a saved view on an archived tag names that tag in the menu', async () => {
    const old = aTag(2, { archived: true, name: 'وسم قديم' });
    answerList(mockApi, { rows: [aRow(1)], tags: [aTag(1), old] });
    renderContacts(<ContactsHost base="admin" initial={{ tag: old.id }} />);
    await within(await menu(F.tag)).findByRole('option', { name: old.name });
    expect(screen.getByRole<HTMLSelectElement>('combobox', { name: F.tag }).value).toBe(old.id);
  });

  it('every filter menu stays within its row, however long a tag name', async () => {
    const name = 'وسم طويل جدا '.repeat(5).slice(0, 60);
    answerList(mockApi, { rows: [aRow(1)], tags: [aTag(1, { name })] });
    renderContacts(<ContactsHost base="admin" />);
    await within(await menu(F.tag)).findByRole('option', { name });
    for (const label of [F.tag, F.channel, F.stage, F.owner]) {
      expect((await menu(label)).className).toContain('max-w-full');
    }
  });

  it('a yes/no field filter chip reads نعم or لا', async () => {
    const yesNo = aField(1, { kind: 'boolean', name: 'مهتم' });
    answerList(mockApi, { rows: [aRow(1)], fields: [yesNo] });
    renderContacts(<ContactsHost base="admin" initial={{ field: yesNo.id, value: 'false' }} />);
    expect(await screen.findByText(`مهتم: ${t.common.no}`)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: F.fieldClear }));
    expect(screen.queryByText(`مهتم: ${t.common.no}`)).toBeNull();
  });
});
