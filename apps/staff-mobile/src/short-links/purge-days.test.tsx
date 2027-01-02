import { counted } from '@ab/core';
import { fillSlots } from '@ab/client-core';
import { RULES, withRules } from '@ab/client-core/short-links/testing';
import { weekdayDayMonth } from '@ab/time';
import { screen } from '@testing-library/react-native';
import { locale, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { NewLinkScreen } from './create/NewLinkScreen';
import { LinkDetailScreen } from './detail/LinkDetailScreen';
import { ShortLinksScreen } from './list/ShortLinksScreen';
import { detail, row } from './testing/link-fixtures';

// The academy deletes an ended link 14 days after its end, not after the 30 the app is built with.
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canDismiss: () => true },
}));

const ended = { status: 'expired', expiresAt: '2026-10-05T09:00:00.000Z' } as const;
const day = (iso: string) => weekdayDayMonth(new Date(iso), { tz: 'Asia/Riyadh', locale });
const deletedOn = fillSlots(t.shortLinks.expiry.ended, {
  date: day(ended.expiresAt),
  purge: day('2026-10-19T09:00:00.000Z'),
});
const serve = (answer: unknown) =>
  mockApi.onRead(
    withRules(
      () => answer,
      () => ({ ...RULES, purgeDays: 14 }),
    ),
  );

test('the list says the day an ended link is deleted, 14 days on', async () => {
  serve({ rows: [row(ended)], total: 1 });
  await renderWithQuery(<ShortLinksScreen can={() => false} base="/sales/more/short-links" />);
  expect(await screen.findByText(new RegExp(deletedOn))).toBeTruthy();
});

test('the page of a link says the same day', async () => {
  serve(detail(ended));
  await renderWithQuery(<LinkDetailScreen code={row().code} base="/more/short-links" />);
  expect(await screen.findByText(deletedOn)).toBeTruthy();
});

test('the form says 14 days before the link is made', async () => {
  const { form } = t.shortLinks;
  serve([]);
  await renderWithQuery(<NewLinkScreen base="/more/short-links" />);
  const note = fillSlots(form.purgeNote, { days: counted(form.days, 14) });
  expect(await screen.findByText(note)).toBeTruthy();
});
