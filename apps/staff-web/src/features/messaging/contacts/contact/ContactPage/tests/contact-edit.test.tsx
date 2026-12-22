import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { ContactPage } from '@/features/messaging/contacts/contact/ContactPage';
import { crmCalls } from '@/features/messaging/contacts/testing/contacts-api';
import { renderContacts } from '@/features/messaging/contacts/testing/contacts-harness';
import {
  aDetail,
  aField,
  aRow,
  aTag,
} from '@/features/messaging/contacts/testing/contacts-fixture';
import type { CrmContactDetail } from '@ab/shared';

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

const C = t.crm.contacts.web.contact;
const ID = aRow(1).id;

function show(detail: CrmContactDetail, options: Parameters<typeof renderContacts>[1] = {}) {
  mockApi.answer('GET', `/crm/contacts/${ID}`, detail);
  mockApi.answer('GET', '/crm/tags', { items: [aTag(1), aTag(2)] });
  mockApi.answer('GET', '/crm/fields', { items: [aField(1)] });
  return renderContacts(<ContactPage base="admin" id={ID} />, options);
}

describe('one contact: tags, fields and reach', () => {
  it('without contacts.edit: tags and fields are read only, no edit button', async () => {
    show(aDetail({ tag_ids: [aTag(1).id], values: [{ field_id: aField(1).id, value: 'يوسف' }] }), {
      keys: ['contacts.read'],
    });
    expect(await screen.findByText(aTag(1).name)).toBeTruthy();
    expect(screen.getByText('يوسف')).toBeTruthy();
    expect(screen.queryByRole('button', { name: C.edit })).toBeNull();
    expect(screen.queryByRole('combobox', { name: C.addTag })).toBeNull();
    expect(
      screen.queryByRole('button', { name: C.removeTag.replace('{name}', aTag(1).name) }),
    ).toBeNull();
  });

  it('with contacts.edit: adds a tag and saves a field value', async () => {
    show(aDetail());
    const add = await screen.findByRole('combobox', { name: C.addTag });
    fireEvent.change(add, { target: { value: aTag(2).id } });
    fireEvent.click(screen.getByRole('button', { name: t.common.add }));
    await waitFor(() =>
      expect(crmCalls(mockApi)).toContainEqual(`POST /crm/contacts/${ID}/tags/${aTag(2).id}`),
    );
    fireEvent.change(screen.getByLabelText(C.fieldsLabel.replace('{name}', aField(1).name)), {
      target: { value: 'سلمى' },
    });
    fireEvent.click(screen.getByRole('button', { name: t.common.save }));
    await waitFor(() =>
      expect(mockApi.writes()).toContainEqual(
        expect.objectContaining({
          method: 'PUT',
          path: `/crm/contacts/${ID}/fields/${aField(1).id}`,
          body: { value: 'سلمى' },
        }),
      ),
    );
  });

  it('a contact out of reach (404) is not found', async () => {
    mockApi.onRead(() => Promise.reject(new Error('404')));
    renderContacts(<ContactPage base="admin" id={ID} />);
    expect(await screen.findByText(t.common.notFound)).toBeTruthy();
  });
});
