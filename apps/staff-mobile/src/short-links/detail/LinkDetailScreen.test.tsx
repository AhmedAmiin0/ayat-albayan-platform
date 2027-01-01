import { z } from 'zod';
import { qrMatrix, qrPath } from '@ab/client-core';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { detail } from '@/short-links/testing/link-fixtures';
import { RULES, withRules } from '@ab/client-core/short-links/testing';
import { LinkDetailScreen } from './LinkDetailScreen';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canDismiss: () => true },
}));

const D = t.shortLinks.detail;
const link = detail();
const render = () => renderWithQuery(<LinkDetailScreen code="K7q2M9xT" base="/more/short-links" />);

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.clear();
  mockApi.onRead(withRules(() => link));
});

test('the page: QR of the short URL, use, the users with their sends, the visitors', async () => {
  await render();
  expect(await screen.findByText(link.title)).toBeTruthy();
  expect(mockApi.reads()).toContainEqual({ method: 'GET', path: '/short-links/K7q2M9xT' });
  const qr = screen.getByTestId('link-qr');
  expect(qr.props.accessibilityLabel).toBe(D.qr);
  expect(screen.getByTestId('link-qr-path').props.d).toBe(qrPath(qrMatrix(link.shortUrl)));
  expect(screen.getByText(/app\.ayatalbayan\.com\/l\/K7q2M9xT/)).toBeTruthy();
  expect(screen.getByText(D.sendErrors.template_not_approved)).toBeTruthy();
  expect(screen.getByText(t.shortLinks.form.unregistered)).toBeTruthy();
  expect(screen.getByText(D.notOpenedYet)).toBeTruthy();
  expect(screen.getAllByText(t.activity.roles.guardian)).toHaveLength(2);
  expect(screen.getByText(new RegExp(D.via.account))).toBeTruthy();
});

test('resend: POST …/resend and the counts it answers', async () => {
  mockApi.onWrite(() => ({ ...link, send: { queued: 1, failed: 1 } }));
  await render();
  await fireEvent.press(
    await screen.findByRole('button', { name: D.resendFailed.replace('{n}', '1') }),
  );
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: '/short-links/K7q2M9xT/resend',
      body: undefined,
    }),
  );
  const said = D.sendResult.replace('{queued}', '1').replace('{failed}', '1');
  expect(await screen.findByText(said)).toBeTruthy();
});

test('revoke asks first, then POST …/revoke; a revoked link offers no action', async () => {
  mockApi.onWrite(() => ({ ...link, status: 'revoked' }));
  await render();
  await fireEvent.press(await screen.findByRole('button', { name: D.revoke }));
  expect(mockApi.writes()).toHaveLength(0);
  mockApi.onRead(withRules(() => ({ ...link, status: 'revoked' })));
  await fireEvent.press(screen.getByRole('button', { name: D.revokeConfirm }));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: '/short-links/K7q2M9xT/revoke',
      body: undefined,
    }),
  );
  expect(await screen.findByText(D.revoked)).toBeTruthy();
  expect(screen.queryByRole('button', { name: D.revoke })).toBeNull();
});

test('edit: PATCH the title, the limit and a new lifetime', async () => {
  mockApi.onWrite(() => link);
  await render();
  await fireEvent.press(await screen.findByRole('button', { name: t.common.edit }));
  await fireEvent.changeText(screen.getByDisplayValue(link.title), 'لقاء جديد');
  await fireEvent.changeText(screen.getByDisplayValue('5'), '');
  await fireEvent.press(
    screen.getByRole('radio', { name: t.shortLinks.form.days.few.replace('{n}', '3') }),
  );
  await fireEvent.press(screen.getByRole('button', { name: D.save }));
  await waitFor(() => expect(mockApi.writes()).not.toHaveLength(0));
  const [method, path, body] =
    mockApi.writes().map((r): [string, string, unknown] => [r.method, r.path, r.body])[0] ?? [];
  expect([method, path]).toEqual(['PATCH', '/short-links/K7q2M9xT']);
  expect(body).toMatchObject({ title: 'لقاء جديد', maxUsers: null });
  expect(typeof z.record(z.string(), z.unknown()).parse(body).expiresAt).toBe('string');
  await waitFor(() => expect(screen.queryByTestId('edit-sheet')).toBeNull());
});

test('extend: «تمديد» opens a lifetime sheet and PATCHes only the expiry', async () => {
  mockApi.onWrite(() => link);
  await render();
  await fireEvent.press(await screen.findByRole('button', { name: D.extend }));
  expect(screen.getByTestId('extend-sheet')).toBeTruthy();
  await fireEvent.press(
    screen.getByRole('radio', { name: t.shortLinks.form.days.other.replace('{n}', '30') }),
  );
  await fireEvent.press(screen.getByRole('button', { name: D.save }));
  await waitFor(() => expect(mockApi.writes()).not.toHaveLength(0));
  const [method, path, body] =
    mockApi.writes().map((r): [string, string, unknown] => [r.method, r.path, r.body])[0] ?? [];
  expect([method, path]).toEqual(['PATCH', '/short-links/K7q2M9xT']);
  expect(Object.keys(z.record(z.string(), z.unknown()).parse(body))).toEqual(['expiresAt']);
  await waitFor(() => expect(screen.queryByTestId('extend-sheet')).toBeNull());
});

test('extend starts on the default of the server', async () => {
  mockApi.onRead(
    withRules(
      () => link,
      () => ({ ...RULES, defaultDays: 10 }),
    ),
  );
  await render();
  await fireEvent.press(await screen.findByRole('button', { name: D.extend }));
  const ten = t.shortLinks.form.days.few.replace('{n}', '10');
  expect(await screen.findByRole('radio', { name: ten })).toBeChecked();
});

test('a link that is gone says so', async () => {
  mockApi.onRead(() => Promise.reject(new ApiError(404, { code: 'short_link_not_found' })));
  await render();
  expect(await screen.findByText(D.errors.not_found)).toBeTruthy();
});
