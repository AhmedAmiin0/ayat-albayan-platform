import { currentServerNow } from '@ab/client-core';
import { counted } from '@ab/core';
import { z } from 'zod';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { ApiError, t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { detail, people } from '@/short-links/testing/link-fixtures';
import { RULES, withRules } from '@ab/client-core/short-links/testing';
import { NewLinkScreen } from './NewLinkScreen';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canDismiss: () => true },
}));

const F = t.shortLinks.form;
const created = { ...detail(), send: null };

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.clear();
  mockApi.onRead(withRules(() => people));
  mockApi.onWrite(() => created);
});

async function fillBasics() {
  await fireEvent.changeText(screen.getByLabelText(F.titleLabel), 'لقاء أولياء الأمور');
  await fireEvent.changeText(screen.getByLabelText(F.target), 'https://meet.google.com/xpr-hmkd');
}

test('nothing typed: each field says what is wrong, no request', async () => {
  await renderWithQuery(<NewLinkScreen base="/more/short-links" />);
  await fireEvent.press(screen.getByRole('button', { name: F.create }));
  expect(screen.getByText(F.errors.title_invalid)).toBeTruthy();
  expect(screen.getByText(F.errors.target_invalid)).toBeTruthy();
  expect(mockApi.writes()).toHaveLength(0);
});

test('open to anyone for the default 7 days: POST /short-links, then the link page', async () => {
  await renderWithQuery(<NewLinkScreen base="/more/short-links" />);
  await fillBasics();
  await fireEvent.changeText(screen.getByLabelText(F.maxUsers), '12');
  await fireEvent.press(screen.getByRole('button', { name: F.create }));
  await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/more/short-links/K7q2M9xT'));
  const [method, path, body] =
    mockApi.writes().map((r): [string, string, unknown] => [r.method, r.path, r.body])[0] ?? [];
  expect([method, path]).toEqual(['POST', '/short-links']);
  expect(body).toMatchObject({
    title: 'لقاء أولياء الأمور',
    targetUrl: 'https://meet.google.com/xpr-hmkd',
    maxUsers: 12,
    audience: 'anyone',
    profileIds: [],
    phones: [],
    sendWhatsapp: false,
  });
  const sent = z.record(z.string(), z.unknown()).parse(body);
  const days = (Date.parse(String(sent.expiresAt)) - currentServerNow().getTime()) / 86_400_000;
  expect(Math.round(days)).toBe(7);
});

const TEN = { ...RULES, defaultDays: 10 };
const chip = (days: number) => screen.findByRole('radio', { name: counted(F.days, days) });

test('default 10 days: the form starts on 10 and the chip is lit', async () => {
  mockApi.onRead(
    withRules(
      () => people,
      () => TEN,
    ),
  );
  await renderWithQuery(<NewLinkScreen base="/more/short-links" />);
  expect(await chip(10)).toBeChecked();
});

test('rules that come late do not overwrite a choice', async () => {
  let arrive: (rules: typeof TEN) => void = () => undefined;
  const late = new Promise((resolve) => {
    arrive = resolve;
  });
  mockApi.onRead(
    withRules(
      () => people,
      () => late,
    ),
  );
  await renderWithQuery(<NewLinkScreen base="/more/short-links" />);
  await fireEvent.press(await chip(3));
  await act(async () => arrive(TEN));
  expect(await chip(10)).not.toBeChecked();
  expect(await chip(3)).toBeChecked();
});

test('an api without the route: the form keeps 7 days', async () => {
  const none = () => Promise.reject(new ApiError(404, { code: 'short_link_not_found' }));
  mockApi.onRead(withRules(() => people, none));
  await renderWithQuery(<NewLinkScreen base="/more/short-links" />);
  expect(await chip(7)).toBeChecked();
});

test('a host off the allow-list comes back as target_not_allowed on the link field', async () => {
  mockApi.onWrite(() => Promise.reject(new ApiError(400, { code: 'target_not_allowed' })));
  await renderWithQuery(<NewLinkScreen base="/sales/more/short-links" />);
  await fillBasics();
  await fireEvent.press(screen.getByRole('button', { name: F.create }));
  expect(await screen.findByText(F.errors.target_not_allowed)).toBeTruthy();
  expect(router.replace).not.toHaveBeenCalled();
});

test('listed people and a number, sent by WhatsApp: the picks go in the body', async () => {
  await renderWithQuery(<NewLinkScreen base="/sales/more/short-links" />);
  await fillBasics();
  await fireEvent.press(screen.getByRole('radio', { name: t.shortLinks.audience.listed }));
  await fireEvent.press(screen.getByRole('button', { name: F.addPeople }));
  await fireEvent.changeText(screen.getByLabelText(t.shortLinks.people.search), 'أحمد');
  await fireEvent.press(await screen.findByRole('checkbox', { name: 'أحمد علي' }));
  await fireEvent.changeText(
    screen.getByLabelText(t.shortLinks.people.notOnPlatform),
    '0551234567',
  );
  await fireEvent.press(screen.getByRole('button', { name: F.add }));
  const done = t.shortLinks.people.done.replace('{n}', '2');
  await fireEvent.press(screen.getByRole('button', { name: done }));
  expect(screen.getByText(`أحمد علي ${F.andPhone}`)).toBeTruthy();
  await fireEvent(screen.getByRole('switch', { name: F.sendWhatsapp }), 'valueChange', true);
  await fireEvent.press(screen.getByRole('button', { name: F.createAndSend }));
  await waitFor(() => expect(mockApi.writes()).not.toHaveLength(0));
  expect(
    mockApi.writes().map((r): [string, string, unknown] => [r.method, r.path, r.body])[0]?.[2],
  ).toMatchObject({
    audience: 'listed',
    profileIds: [people[0]?.id],
    phones: ['+966551234567'],
    sendWhatsapp: true,
  });
});
