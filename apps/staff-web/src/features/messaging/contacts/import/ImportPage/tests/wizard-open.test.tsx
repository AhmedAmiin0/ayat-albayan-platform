import { fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { ApiError, t } from '@ab/web-kit';
import { ImportHost } from '@/features/messaging/contacts/testing/route-hosts';
import { renderContacts } from '@/features/messaging/contacts/testing/contacts-harness';
import { anImport } from '@/features/messaging/contacts/testing/contacts-fixture';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/contacts/testing/fake-link')).FakeLink,
}));

beforeEach(() => {
  mockApi.answer('GET', '/crm/fields', { items: [] });
  mockApi.answer('GET', '/crm/tags', { items: [] });
});
afterEach(() => mockApi.reset());

const S = t.crm.contacts.web.import;
const IMP = anImport();
const open = (read: () => unknown) => {
  mockApi.onRead(read);
  renderContacts(<ImportHost initial={IMP.id} />);
};

describe('an import opened from the id in the address', () => {
  it('shows the loading state while the import is read', async () => {
    open(() => new Promise(() => undefined));
    expect((await screen.findByRole('status')).getAttribute('aria-busy')).toBe('true');
    expect(screen.queryByLabelText(S.pick)).toBeNull();
  });

  it('a failed read offers a retry, which opens the import', async () => {
    let fail = true;
    open(() => (fail ? Promise.reject(new ApiError(500)) : IMP));
    expect(await screen.findByText(t.common.loadFailed)).toBeTruthy();
    fail = false;
    fireEvent.click(screen.getByRole('button', { name: t.common.retry }));
    expect(await screen.findByText(S.mapIntro.replace('{file}', IMP.file_name))).toBeTruthy();
  });

  it('a 404 says the import was not found, with no retry', async () => {
    open(() => Promise.reject(new ApiError(404, { code: 'not_found' })));
    expect(await screen.findByText(t.common.notFound)).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.common.retry })).toBeNull();
  });

  it('a 404 offers a new file, which opens the upload step', async () => {
    open(() => Promise.reject(new ApiError(404, { code: 'not_found' })));
    fireEvent.click(await screen.findByRole('button', { name: S.newFile }));
    expect(await screen.findByLabelText(S.pick)).toBeTruthy();
  });
});
