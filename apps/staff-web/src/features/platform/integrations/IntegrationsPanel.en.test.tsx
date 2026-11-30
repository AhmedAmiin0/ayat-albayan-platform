import en from '@ab/shared/i18n/en.json';
import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithClient, routeFetch } from '@/features/messaging/inbox/testing/test-utils';
import { integrationItems } from './integrations.fixture';
import { IntegrationsPanel } from './IntegrationsPanel';
import { byPath, mockCall } from '@ab/testing/mock-call';

vi.mock('@ab/web-kit/lib/i18n/i18n', async (orig) => ({ ...(await orig<object>()), t: en }));
vi.mock('@ab/web-kit/lib/i18n/locale', async (orig) => ({
  ...(await orig<object>()),
  locale: 'en',
}));
const apiFetch = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

describe('«التكاملات», English', () => {
  it('title, groups, labels and states read in English', async () => {
    routeFetch(apiFetch, [['/settings/integrations', integrationItems()]]);
    renderWithClient(<IntegrationsPanel query="" onSaved={vi.fn()} />);
    expect(await screen.findByRole('group', { name: 'WhatsApp chat line' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Integrations' })).toBeTruthy();
    expect(screen.getByLabelText('Exchange rate provider URL')).toBeTruthy();
    expect(screen.getByText('Set on the server')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Save integrations' })).toBeTruthy();
    expect(screen.getAllByText('Not set').length).toBeGreaterThan(0);
  });
});
