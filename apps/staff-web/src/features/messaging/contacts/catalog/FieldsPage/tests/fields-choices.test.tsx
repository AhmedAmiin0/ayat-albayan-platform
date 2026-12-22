import type { CrmField } from '@ab/shared';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { ApiError, t } from '@ab/web-kit';
import { FieldsPage } from '@/features/messaging/contacts/catalog/FieldsPage';
import { renderContacts } from '@/features/messaging/contacts/testing/contacts-harness';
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

async function openEdit(field: CrmField) {
  mockApi.answer('GET', '/crm/fields', { items: [field] });
  mockApi.answer('PATCH', `/crm/fields/${field.id}`, field);
  renderContacts(<FieldsPage />);
  fireEvent.click(
    await screen.findByRole('button', { name: t.common.rowActions.replace('{name}', field.name) }),
  );
  fireEvent.click(screen.getByRole('menuitem', { name: t.common.edit }));
  return screen.findByRole('dialog', { name: W.editTitle });
}

const saved = () => mockApi.writes().find((w) => w.method === 'PATCH')?.body;

describe('choices', () => {
  it('a text field shows no choices box, and its rename sends no choices', async () => {
    const dialog = await openEdit(aField(1));
    expect(within(dialog).queryByLabelText(new RegExp(W.choices))).toBeNull();
    fireEvent.change(within(dialog).getByLabelText(new RegExp(W.name)), {
      target: { value: 'اسم جديد' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: t.common.save }));
    await waitFor(() => expect(saved()).toEqual({ name: 'اسم جديد' }));
  });

  it('a saved choice cannot be removed or edited; new ones join it', async () => {
    const dialog = await openEdit(aField(2, { kind: 'choice', choices: ['السعودية'] }));
    const kept = within(dialog).getByRole('list', { name: W.savedChoices });
    expect(within(kept).getByText('السعودية')).toBeTruthy();
    expect(within(kept).queryByRole('button')).toBeNull();
    fireEvent.change(within(dialog).getByLabelText(new RegExp(W.newChoices)), {
      target: { value: 'مصر، قطر' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: t.common.save }));
    await waitFor(() =>
      expect(saved()).toEqual({ name: aField(2).name, choices: ['السعودية', 'مصر', 'قطر'] }),
    );
  });

  it('the choices box shows once the kind is a choice', async () => {
    mockApi.answer('GET', '/crm/fields', { items: [] });
    renderContacts(<FieldsPage />);
    fireEvent.click(await screen.findByRole('button', { name: W.add }));
    const dialog = await screen.findByRole('dialog', { name: W.add });
    expect(within(dialog).queryByLabelText(new RegExp(W.choices))).toBeNull();
    fireEvent.change(within(dialog).getByRole('combobox', { name: W.kind }), {
      target: { value: 'choice' },
    });
    expect(within(dialog).getByLabelText(new RegExp(W.choices))).toBeTruthy();
  });

  it('a failed archive shows its error above the list', async () => {
    mockApi.answer('GET', '/crm/fields', { items: [aField(1)] });
    mockApi.onWrite(() => Promise.reject(new ApiError(500)));
    renderContacts(<FieldsPage />);
    fireEvent.click(
      await screen.findByRole('button', {
        name: t.common.rowActions.replace('{name}', aField(1).name),
      }),
    );
    fireEvent.click(screen.getByRole('menuitem', { name: t.crm.contacts.common.archive }));
    expect(await screen.findByText(t.crm.contacts.common.errors.failed)).toBeTruthy();
  });
});
