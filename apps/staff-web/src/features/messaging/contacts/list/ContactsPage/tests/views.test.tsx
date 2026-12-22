import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { ContactsHost } from '@/features/messaging/contacts/testing/route-hosts';
import { answerList, crmCalls } from '@/features/messaging/contacts/testing/contacts-api';
import { renderContacts } from '@/features/messaging/contacts/testing/contacts-harness';
import { aTag, aView } from '@/features/messaging/contacts/testing/contacts-fixture';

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
const tab = (name: RegExp) => screen.findByRole('tab', { name });

describe('views', () => {
  it('the four built-in views with their counts, then the saved views', async () => {
    answerList(mockApi, { views: [aView(1)] });
    renderContacts(<ContactsHost base="admin" />);
    await screen.findByText('40');
    expect((await tab(new RegExp(L.views.all))).textContent).toContain('40');
    expect((await tab(new RegExp(L.views.leads))).textContent).toContain('30');
    expect((await tab(new RegExp(L.views.guardians))).textContent).toContain('9');
    expect((await tab(new RegExp(L.views.unowned))).textContent).toContain('12');
    expect(await tab(/عرض 1/)).toBeTruthy();
  });

  it('a built-in tab reads the list in that view', async () => {
    answerList(mockApi);
    renderContacts(<ContactsHost base="admin" />);
    fireEvent.click(await tab(new RegExp(L.views.guardians)));
    await waitFor(() =>
      expect(crmCalls(mockApi)).toContainEqual(expect.stringContaining('view=guardians')),
    );
  });

  it('a saved view reads with its own filters', async () => {
    const tagged = aView(2, { filters: { view: 'leads', tag: aTag(1).id } });
    answerList(mockApi, { views: [tagged], tags: [aTag(1)] });
    renderContacts(<ContactsHost base="admin" />);
    fireEvent.click(await tab(/عرض 2/));
    await waitFor(() =>
      expect(crmCalls(mockApi)).toContainEqual(expect.stringContaining(`tag=${aTag(1).id}`)),
    );
  });

  it('«حفظ العرض الحالي» asks a name and saves the current filters', async () => {
    answerList(mockApi);
    mockApi.answer('POST', '/crm/contact-views', aView(3, { name: 'المهتمون' }));
    renderContacts(<ContactsHost base="admin" />);
    fireEvent.click(await tab(new RegExp(L.views.leads)));
    fireEvent.click(screen.getByRole('button', { name: L.saveView }));
    const dialog = await screen.findByRole('dialog', { name: L.saveViewTitle });
    fireEvent.change(within(dialog).getByLabelText(new RegExp(L.viewName)), {
      target: { value: 'المهتمون' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: t.common.save }));
    await waitFor(() =>
      expect(mockApi.writes()).toContainEqual(
        expect.objectContaining({
          method: 'POST',
          path: '/crm/contact-views',
          body: { name: 'المهتمون', filters: expect.objectContaining({ view: 'leads' }) },
        }),
      ),
    );
  });

  it('an empty name is refused at the field and nothing is saved', async () => {
    answerList(mockApi);
    renderContacts(<ContactsHost base="admin" />);
    fireEvent.click(await screen.findByRole('button', { name: L.saveView }));
    const dialog = await screen.findByRole('dialog', { name: L.saveViewTitle });
    fireEvent.click(within(dialog).getByRole('button', { name: t.common.save }));
    expect(await within(dialog).findByRole('alert')).toBeTruthy();
    expect(mockApi.writes()).toEqual([]);
  });

  it('renames and deletes one’s own active view', async () => {
    answerList(mockApi, { views: [aView(1)] });
    mockApi.answer('PATCH', `/crm/contact-views/${aView(1).id}`, aView(1, { name: 'جديد' }));
    renderContacts(<ContactsHost base="admin" />);
    fireEvent.click(await tab(/عرض 1/));
    const menu = L.viewActions.replace('{name}', aView(1).name);
    fireEvent.click(await screen.findByRole('button', { name: menu }));
    fireEvent.click(screen.getByRole('menuitem', { name: L.renameViewTitle }));
    const dialog = await screen.findByRole('dialog', { name: L.renameViewTitle });
    fireEvent.change(within(dialog).getByLabelText(new RegExp(L.viewName)), {
      target: { value: 'جديد' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: t.common.save }));
    await waitFor(() =>
      expect(mockApi.writes()).toContainEqual(
        expect.objectContaining({ method: 'PATCH', body: { name: 'جديد' } }),
      ),
    );
    fireEvent.click(await screen.findByRole('button', { name: menu }));
    fireEvent.click(screen.getByRole('menuitem', { name: L.deleteView }));
    const confirm = await screen.findByRole('dialog', { name: L.deleteView });
    fireEvent.click(within(confirm).getByRole('button', { name: t.common.delete }));
    await waitFor(() =>
      expect(mockApi.writes()).toContainEqual(
        expect.objectContaining({ method: 'DELETE', path: `/crm/contact-views/${aView(1).id}` }),
      ),
    );
  });
});
