import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { FieldsPage } from '@/features/messaging/contacts/catalog/FieldsPage';
import { ALL_KEYS, renderContacts } from '@/features/messaging/contacts/testing/contacts-harness';
import { aField } from '@/features/messaging/contacts/testing/contacts-fixture';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/contacts/testing/fake-link')).FakeLink,
}));

afterEach(() => mockApi.reset());

const W = t.crm.contacts.web.fields;
const C = t.crm.contacts.common;

describe('the custom fields page', () => {
  it('needs fields.manage', async () => {
    renderContacts(<FieldsPage />, { keys: ALL_KEYS.filter((k) => k !== 'fields.manage') });
    expect(await screen.findByText(t.common.notFound)).toBeTruthy();
  });

  it('lists each field with its kind and choices', async () => {
    const choice = aField(2, { kind: 'choice', choices: ['نعم', 'لاحقًا'] });
    mockApi.answer('GET', '/crm/fields', { items: [aField(1), choice] });
    renderContacts(<FieldsPage />);
    const list = await screen.findByRole('list', { name: W.title });
    expect(within(list).getByText(C.fieldKind.text)).toBeTruthy();
    expect(within(list).getByText(C.fieldKind.choice)).toBeTruthy();
    expect(within(list).getByText('نعم، لاحقًا')).toBeTruthy();
  });

  it('creates a choice field with its choices', async () => {
    mockApi.answer('GET', '/crm/fields', { items: [] });
    mockApi.answer('POST', '/crm/fields', aField(3));
    renderContacts(<FieldsPage />);
    fireEvent.click(await screen.findByRole('button', { name: W.add }));
    const dialog = await screen.findByRole('dialog', { name: W.add });
    fireEvent.change(within(dialog).getByLabelText(new RegExp(W.name)), {
      target: { value: 'الدولة' },
    });
    fireEvent.change(within(dialog).getByRole('combobox', { name: W.kind }), {
      target: { value: 'choice' },
    });
    fireEvent.change(within(dialog).getByLabelText(new RegExp(W.choices)), {
      target: { value: 'السعودية، مصر' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: t.common.save }));
    await waitFor(() =>
      expect(mockApi.writes()).toContainEqual(
        expect.objectContaining({
          path: '/crm/fields',
          body: { name: 'الدولة', kind: 'choice', choices: ['السعودية', 'مصر'] },
        }),
      ),
    );
  });

  it('a choice field with no choices is refused before anything is sent', async () => {
    mockApi.answer('GET', '/crm/fields', { items: [] });
    renderContacts(<FieldsPage />);
    fireEvent.click(await screen.findByRole('button', { name: W.add }));
    const dialog = await screen.findByRole('dialog', { name: W.add });
    fireEvent.change(within(dialog).getByLabelText(new RegExp(W.name)), {
      target: { value: 'الدولة' },
    });
    fireEvent.change(within(dialog).getByRole('combobox', { name: W.kind }), {
      target: { value: 'choice' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: t.common.save }));
    expect(await within(dialog).findByText(W.choices_kind)).toBeTruthy();
    expect(mockApi.writes()).toEqual([]);
  });

  it('an existing field keeps its kind and archives with a PATCH', async () => {
    mockApi.answer('GET', '/crm/fields', { items: [aField(1)] });
    renderContacts(<FieldsPage />);
    fireEvent.click(
      await screen.findByRole('button', {
        name: t.common.rowActions.replace('{name}', aField(1).name),
      }),
    );
    fireEvent.click(screen.getByRole('menuitem', { name: C.archive }));
    await waitFor(() =>
      expect(mockApi.writes()).toContainEqual(
        expect.objectContaining({ method: 'PATCH', body: { archived: true } }),
      ),
    );
    fireEvent.click(
      screen.getByRole('button', { name: t.common.rowActions.replace('{name}', aField(1).name) }),
    );
    fireEvent.click(screen.getByRole('menuitem', { name: t.common.edit }));
    const dialog = await screen.findByRole('dialog', { name: W.editTitle });
    expect(within(dialog).getByRole('combobox', { name: W.kind }).hasAttribute('disabled')).toBe(
      true,
    );
  });
});
