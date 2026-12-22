import { fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { ImportHost } from '@/features/messaging/contacts/testing/route-hosts';
import { renderContacts } from '@/features/messaging/contacts/testing/contacts-harness';
import { aField, anImport, aTag } from '@/features/messaging/contacts/testing/contacts-fixture';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/contacts/testing/fake-link')).FakeLink,
}));

const S = t.crm.contacts.web.import;
const TWO = t.crm.contacts.common.twoPhoneColumns;
const IMP = anImport();

beforeEach(() => {
  mockApi.answer('GET', '/crm/fields', { items: [aField(1)] });
  mockApi.answer('GET', '/crm/tags', { items: [aTag(1)] });
  mockApi.answer('POST', '/crm/contact-imports', IMP);
  mockApi.answer('GET', `/crm/contact-imports/${IMP.id}`, IMP);
});
afterEach(() => mockApi.reset());

describe('the CSV import wizard: the mapping step', () => {
  it('says once that only the first number is kept when two columns point at the phone', async () => {
    renderContacts(<ImportHost />);
    const file = new File(['Name,Phone\nأم سلمى,0500000101\n'], 'leads.csv', { type: 'text/csv' });
    fireEvent.change(await screen.findByLabelText(S.pick), { target: { files: [file] } });
    await screen.findByText(S.mapIntro.replace('{file}', IMP.file_name));
    expect(screen.queryByText(TWO)).toBeNull();
    const created = screen.getByRole('combobox', {
      name: S.targetOf.replace('{column}', 'Created'),
    });
    fireEvent.change(created, { target: { value: 'phone' } });
    expect(screen.getAllByText(TWO)).toHaveLength(1);
    fireEvent.change(created, { target: { value: 'ignore' } });
    expect(screen.queryByText(TWO)).toBeNull();
  });
});
