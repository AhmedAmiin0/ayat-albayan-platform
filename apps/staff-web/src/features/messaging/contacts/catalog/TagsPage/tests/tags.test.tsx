import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { TagsPage } from '@/features/messaging/contacts/catalog/TagsPage';
import { ALL_KEYS, renderContacts } from '@/features/messaging/contacts/testing/contacts-harness';
import { aTag } from '@/features/messaging/contacts/testing/contacts-fixture';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/contacts/testing/fake-link')).FakeLink,
}));

afterEach(() => mockApi.reset());

const W = t.crm.contacts.web.tags;
const C = t.crm.contacts.common;
const menuOf = (name: string) => t.common.rowActions.replace('{name}', name);

describe('the tags page', () => {
  it('needs tags.manage', async () => {
    renderContacts(<TagsPage />, { keys: ALL_KEYS.filter((k) => k !== 'tags.manage') });
    expect(await screen.findByText(t.common.notFound)).toBeTruthy();
    expect(mockApi.requests()).toEqual([]);
  });

  it('lists every tag on its tone with its count in Arabic number agreement; archived ones are marked', async () => {
    mockApi.answer('GET', '/crm/tags', { items: [aTag(1), aTag(2, { archived: true })] });
    renderContacts(<TagsPage />);
    const list = await screen.findByRole('list', { name: W.title });
    const first = within(list).getByText(aTag(1).name);
    expect(first.getAttribute('style')).toContain('var(--avatar-2)');
    expect(within(list).getByText('جهة اتصال واحدة')).toBeTruthy();
    expect(within(list).getByText('جهتا اتصال')).toBeTruthy();
    expect(within(list).getAllByText(C.archived)).toHaveLength(1);
  });

  it('a 60-character name shows whole: its pill wraps and grows instead of cutting it', async () => {
    const name = 'وسم طويل جدا '.repeat(5).slice(0, 60);
    mockApi.answer('GET', '/crm/tags', { items: [aTag(1, { name })] });
    renderContacts(<TagsPage />);
    const pill = await screen.findByText(name);
    expect(pill.className).toContain('min-h-7');
    expect(pill.className).toContain('wrap-anywhere');
    expect(pill.className).toContain('max-w-full');
    expect(pill.className).not.toMatch(/(^|\s)(h-7|truncate)(\s|$)/);
  });

  it('creates a tag with a name and one of the six tones', async () => {
    mockApi.answer('GET', '/crm/tags', { items: [] });
    mockApi.answer('POST', '/crm/tags', aTag(3));
    renderContacts(<TagsPage />);
    fireEvent.click(await screen.findByRole('button', { name: W.add }));
    const dialog = await screen.findByRole('dialog', { name: W.add });
    fireEvent.change(within(dialog).getByLabelText(new RegExp(W.name)), {
      target: { value: 'مهتم' },
    });
    fireEvent.click(within(dialog).getByRole('radio', { name: C.tone.replace('{n}', '4') }));
    fireEvent.click(within(dialog).getByRole('button', { name: t.common.save }));
    await waitFor(() =>
      expect(mockApi.writes()).toContainEqual(
        expect.objectContaining({
          method: 'POST',
          path: '/crm/tags',
          body: { name: 'مهتم', color: 3 },
        }),
      ),
    );
  });

  it('archives and unarchives: a PATCH, never a delete', async () => {
    mockApi.answer('GET', '/crm/tags', { items: [aTag(1), aTag(2, { archived: true })] });
    renderContacts(<TagsPage />);
    fireEvent.click(await screen.findByRole('button', { name: menuOf(aTag(1).name) }));
    fireEvent.click(screen.getByRole('menuitem', { name: C.archive }));
    fireEvent.click(screen.getByRole('button', { name: menuOf(aTag(2).name) }));
    fireEvent.click(screen.getByRole('menuitem', { name: C.unarchive }));
    await waitFor(() => expect(mockApi.writes()).toHaveLength(2));
    expect(mockApi.writes()).toEqual([
      expect.objectContaining({
        method: 'PATCH',
        path: `/crm/tags/${aTag(1).id}`,
        body: { archived: true },
      }),
      expect.objectContaining({
        method: 'PATCH',
        path: `/crm/tags/${aTag(2).id}`,
        body: { archived: false },
      }),
    ]);
  });
});
