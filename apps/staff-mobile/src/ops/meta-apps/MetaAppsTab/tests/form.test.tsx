import { act, fireEvent, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { aMetaApp } from '@/ops/meta-apps/meta-apps-fixtures';
import { renderTab } from './meta-apps-tab.testing';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const m = t.metaApps;
const APP = aMetaApp();
const settle = () => act(() => new Promise((done) => setTimeout(done, 0)));
const type = (label: string, text: string) =>
  fireEvent.changeText(screen.getByLabelText(label), text);
const save = () => fireEvent.press(screen.getByRole('button', { name: m.actions.save }));

beforeEach(() => {
  mockApi.reset();
  mockApi.answer('GET', '/admin/meta-apps', [APP]);
});

test('«إضافة» sends the new app, then stays open on it for the secrets', async () => {
  const created = aMetaApp({ id: '9b3e4c62-2d9a-4e41-9f3c-5a7d9ebf3142', label: 'New app' });
  mockApi.answer('POST', '/admin/meta-apps', created);
  await renderTab();
  await fireEvent.press(await screen.findByRole('button', { name: m.actions.add }));
  expect(screen.getByRole('header', { name: m.form.addTitle })).toBeTruthy();
  expect(screen.queryByLabelText(m.secrets.access_token)).toBeNull();
  await type(m.fields.label, 'New app');
  await type(m.fields.app_id, '1234567890');
  await type(m.fields.api_version, 'v23.0');
  await save();
  await settle();
  expect(mockApi.writes()).toEqual([
    {
      method: 'POST',
      path: '/admin/meta-apps',
      body: {
        label: 'New app',
        business_id: null,
        app_id: '1234567890',
        api_version: 'v23.0',
        enabled: true,
      },
    },
  ]);
  expect(await screen.findByRole('header', { name: m.form.editTitle })).toBeTruthy();
  expect(screen.getByLabelText(m.secrets.access_token)).toBeTruthy();
});

test('a version not like v23.0 is refused under its field; nothing is sent', async () => {
  await renderTab();
  await fireEvent.press(await screen.findByRole('button', { name: m.actions.add }));
  await type(m.fields.label, 'New app');
  await type(m.fields.app_id, '1234567890');
  await type(m.fields.api_version, '23');
  await save();
  await settle();
  expect(screen.getByLabelText(m.fields.api_version).props.accessibilityHint).toBe(
    m.errors.invalid_version,
  );
  expect(mockApi.writes()).toEqual([]);
});

test('«تعديل» opens the saved values and sends the change, then shows the list', async () => {
  mockApi.answer('PATCH', `/admin/meta-apps/${APP.id}`, { ...APP, api_version: 'v24.0' });
  await renderTab();
  await fireEvent.press(
    await screen.findByRole('button', { name: `${m.actions.edit} — ${APP.label}` }),
  );
  expect(screen.getByLabelText(m.fields.app_id).props.value).toBe('1234567890');
  await type(m.fields.api_version, 'v24.0');
  await save();
  await settle();
  expect(mockApi.writes()).toEqual([
    {
      method: 'PATCH',
      path: `/admin/meta-apps/${APP.id}`,
      body: {
        label: 'Academy app',
        business_id: '5550001',
        app_id: '1234567890',
        api_version: 'v24.0',
        enabled: true,
      },
    },
  ]);
  expect(await screen.findByRole('header', { name: m.title })).toBeTruthy();
});

test('«إلغاء» goes back to the list without sending', async () => {
  await renderTab();
  await fireEvent.press(await screen.findByRole('button', { name: m.actions.add }));
  await fireEvent.press(screen.getByRole('button', { name: m.actions.cancel }));
  expect(await screen.findByText('Academy app')).toBeTruthy();
  expect(mockApi.writes()).toEqual([]);
});

test('the fields read as on the web: name, app id, business id, then version', async () => {
  await renderTab();
  await fireEvent.press(await screen.findByRole('button', { name: m.actions.add }));
  const labels = [m.fields.label, m.fields.app_id, m.fields.business_id, m.fields.api_version];
  const fields = labels.map((l) => screen.getByLabelText(l));
  const wanted = new Set<unknown>(fields);
  const order: unknown[] = [];
  const visit = (n: { children?: readonly unknown[] }) => {
    if (wanted.has(n)) order.push(n);
    for (const c of n.children ?? []) if (typeof c === 'object' && c !== null) visit(c);
  };
  visit(screen.root ?? {});
  expect(order).toEqual(fields);
});
