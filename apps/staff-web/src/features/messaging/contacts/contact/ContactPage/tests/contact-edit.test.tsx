import { crmContactsKeys } from '@ab/client-core';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { ApiError, t } from '@ab/web-kit';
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
    mockApi.onRead(() => Promise.reject(new ApiError(404, { code: 'contact_not_found' })));
    renderContacts(<ContactPage base="admin" id={ID} />);
    expect(await screen.findByText(t.common.notFound)).toBeTruthy();
  });

  it('no answer is not «not found»: it says the read failed and offers a retry', async () => {
    mockApi.onRead(() => Promise.reject(new TypeError('Failed to fetch')));
    renderContacts(<ContactPage base="admin" id={ID} />);
    expect(await screen.findByText(t.common.loadFailed)).toBeTruthy();
    expect(screen.getByRole('button', { name: t.common.retry })).toBeTruthy();
    expect(screen.queryByText(t.common.notFound)).toBeNull();
  });

  it('a 404 replaces a cached contact; a failed re-read keeps it', async () => {
    const client = renderContacts(<ContactPage base="admin" id={ID} />);
    client.setQueryData(crmContactsKeys.one(ID), aDetail({ name: 'جهة محفوظة' }));
    mockApi.onRead(() => Promise.reject(new TypeError('Failed to fetch')));
    expect(await screen.findByText('جهة محفوظة')).toBeTruthy();
    mockApi.onRead(() => Promise.reject(new ApiError(404, { code: 'contact_not_found' })));
    await client.refetchQueries({ queryKey: crmContactsKeys.one(ID) });
    expect(await screen.findByText(t.common.notFound)).toBeTruthy();
  });
});
