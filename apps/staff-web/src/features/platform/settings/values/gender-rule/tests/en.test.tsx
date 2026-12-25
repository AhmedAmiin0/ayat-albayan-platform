import en from '@ab/shared/i18n/en.json';
import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { byPath, mockCall } from '@ab/testing/mock-call';
import {
  control,
  lines,
  openRule,
} from '@/features/platform/settings/values/gender-rule/gender-rule.testing';
import { findRow, renderValues } from '@/features/platform/settings/values/values-test-utils';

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
vi.mock('@ab/web-kit/auth/use-permissions', () => ({
  usePermissions: () => ({ permissions: [], can: () => true }),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

afterEach(() => apiFetch.mockReset());

it('the row, the drawer and the question read in English', async () => {
  renderValues(apiFetch, { rule: { changed: { at: '2026-10-05T10:00:00Z', by: 'Mona' } } });
  const row = await findRow('Who teaches the girls?');
  expect(await within(row).findByText('Women teachers only')).toBeTruthy();
  const box = await openRule('Women teachers only');
  expect(within(box).getByText(/^Last changed: .+ by Mona$/)).toBeTruthy();
  fireEvent.click(control(box, 'Men and women teachers'));
  fireEvent.click(control(box, 'Save'));
  const question = screen.getByRole('dialog', { name: 'Let men teach girls?' });
  expect(lines(question)).toEqual([
    'The rule now: Women teachers only',
    'After saving: Men and women teachers',
    en.genderRule.looserBooking,
    en.genderRule.looserFilter,
  ]);
  expect(control(question, 'Allow men and women teachers')).toBeTruthy();
});
