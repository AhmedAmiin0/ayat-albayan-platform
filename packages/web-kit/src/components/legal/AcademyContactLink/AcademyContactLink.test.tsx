import { screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderWithClient } from '@ab/web-kit/testing/query-render';
import { AcademyContactLink } from './AcademyContactLink';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const answer = (academy_contact: unknown) => mockApi.onRead(() => ({ academy_contact }));
const FALLBACK = 'no contact';

afterEach(() => mockApi.reset('read'));

describe('AcademyContactLink: settings.academy_contact from GET /settings/public', () => {
  it('the email as a mailto link, LTR inside the RTL text', async () => {
    answer({ site: 'ayatalbayan.com', email: 'help@example.org' });
    renderWithClient(<AcademyContactLink fallback={FALLBACK} />);
    const link = await screen.findByRole('link', { name: 'help@example.org' });
    expect(link.getAttribute('href')).toBe('mailto:help@example.org');
    expect(link.getAttribute('dir')).toBe('ltr');
    expect(mockApi.reads()).toContainEqual({ method: 'GET', path: '/settings/public' });
  });

  it('no email: the site, opened over https in a new tab', async () => {
    answer({ site: 'ayatalbayan.com' });
    renderWithClient(<AcademyContactLink fallback={FALLBACK} />);
    const link = await screen.findByRole('link', { name: 'ayatalbayan.com' });
    expect(link.getAttribute('href')).toBe('https://ayatalbayan.com');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('while loading or when the API fails: the built-in site (the registry default)', async () => {
    mockApi.onRead(() => Promise.reject(new Error('offline')));
    const { client } = renderWithClient(<AcademyContactLink fallback={FALLBACK} />);
    expect(screen.getByRole('link', { name: 'ayatalbayan.com' })).toBeTruthy();
    const state = () => client.getQueryState(['settings', 'public'])?.status;
    await waitFor(() => expect(state()).toBe('error'));
    expect(screen.getByRole('link', { name: 'ayatalbayan.com' })).toBeTruthy();
  });

  it('nothing usable in the setting: the fallback text, no link', async () => {
    answer({});
    renderWithClient(<AcademyContactLink fallback={FALLBACK} />);
    expect(await screen.findByText(FALLBACK)).toBeTruthy();
    expect(screen.queryByRole('link')).toBeNull();
  });
});
