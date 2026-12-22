import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { ContactPanelParts } from '@/features/messaging/contacts/panel/ContactPanelParts';
import { crmCalls } from '@/features/messaging/contacts/testing/contacts-api';
import { renderContacts } from '@/features/messaging/contacts/testing/contacts-harness';
import {
  aDetail,
  aField,
  aRow,
  aTag,
  NOW,
} from '@/features/messaging/contacts/testing/contacts-fixture';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

afterEach(() => mockApi.reset());

const C = t.crm.contacts.web.contact;
const PHONE = '+966500000101';
const ROW = aRow(1, { phones: [PHONE] });

function answer() {
  mockApi.answer('GET', '/crm/contacts', {
    items: [aRow(2), ROW],
    next_cursor: null,
    server_now: NOW,
  });
  mockApi.answer('GET', `/crm/contacts/${ROW.id}`, {
    ...aDetail({ tag_ids: [aTag(1).id], values: [{ field_id: aField(1).id, value: 'يوسف' }] }),
  });
  mockApi.answer('GET', '/crm/tags', { items: [aTag(1), aTag(2)] });
  mockApi.answer('GET', '/crm/fields', { items: [aField(1)] });
}

describe('the inbox panel’s tags and fields', () => {
  it('contacts off: nothing shows and not one contacts request', async () => {
    answer();
    renderContacts(<ContactPanelParts phone={PHONE} />, { on: false });
    await new Promise((done) => setTimeout(done, 30));
    expect(screen.queryByRole('region', { name: C.tags })).toBeNull();
    expect(crmCalls(mockApi)).toEqual([]);
  });

  it('on without contacts.read: nothing shows and nothing is asked', async () => {
    answer();
    renderContacts(<ContactPanelParts phone={PHONE} />, { keys: ['inbox.read'] });
    await new Promise((done) => setTimeout(done, 30));
    expect(screen.queryByRole('region', { name: C.tags })).toBeNull();
    expect(crmCalls(mockApi)).toEqual([]);
  });

  it('contacts.read only: the chat’s contact (found by its number) read only', async () => {
    answer();
    renderContacts(<ContactPanelParts phone={PHONE} />, { keys: ['contacts.read'] });
    const tags = await screen.findByRole('region', { name: C.tags });
    expect(await within(tags).findByText(aTag(1).name)).toBeTruthy();
    const fields = screen.getByRole('region', { name: C.fields });
    expect(await within(fields).findByText('يوسف')).toBeTruthy();
    expect(screen.queryByRole('combobox')).toBeNull();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(crmCalls(mockApi)).toContainEqual(`GET /crm/contacts/${ROW.id}`);
  });

  it('with contacts.edit: a tag is removed and a field edited', async () => {
    answer();
    renderContacts(<ContactPanelParts phone={PHONE} />, {
      keys: ['contacts.read', 'contacts.edit'],
    });
    const remove = await screen.findByRole('button', {
      name: C.removeTag.replace('{name}', aTag(1).name),
    });
    fireEvent.click(remove);
    await waitFor(() =>
      expect(crmCalls(mockApi)).toContainEqual(`DELETE /crm/contacts/${ROW.id}/tags/${aTag(1).id}`),
    );
    expect(screen.getByLabelText(C.fieldsLabel.replace('{name}', aField(1).name))).toBeTruthy();
    expect(screen.queryByPlaceholderText(C.newTag)).toBeNull();
  });

  it('with tags.manage: a typed tag is made and put on by its own clear button', async () => {
    answer();
    mockApi.answer('POST', '/crm/tags', aTag(3));
    renderContacts(<ContactPanelParts phone={PHONE} />, {
      keys: ['contacts.read', 'contacts.edit', 'tags.manage'],
    });
    fireEvent.change(await screen.findByRole('textbox', { name: C.newTagName }), {
      target: { value: 'مهتم' },
    });
    fireEvent.click(screen.getByRole('button', { name: C.createTag }));
    await waitFor(() => expect(crmCalls(mockApi)).toContainEqual('POST /crm/tags'));
    expect(screen.queryByRole('button', { name: C.newTag })).toBeNull();
  });
});
