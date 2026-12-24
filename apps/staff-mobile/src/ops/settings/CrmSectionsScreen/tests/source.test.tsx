import { ApiError } from '@ab/client-core';
import { PUBLIC_CONFIG_QUERY_KEY } from '@ab/settings';
import { aPipelinesView } from '@ab/shared/testing';
import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery, seedPublicConfig } from '@/test/query';
import { CrmSectionsScreen } from '@/ops/settings/CrmSectionsScreen';
import { aCrmSectionsView, mockApi, PATH } from './crm-sections.testing';

jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => true, replace: jest.fn(), push: jest.fn() },
}));

const S = t.crm.pipeline.source;
const SOURCE = '/admin/crm/pipeline/source';
const pill = (name: string) => screen.getByRole('radio', { name });

async function show(input: { on?: boolean; view?: unknown; keys?: string[] } = {}) {
  mockApi.answer('GET', PATH, aCrmSectionsView(input.on === false ? [] : ['pipeline']));
  mockApi.answer('GET', '/crm/pipelines', input.view ?? aPipelinesView().build());
  const keys = input.keys;
  if (keys) mockApi.onRead(async () => ({ role: 'admin', permissions: keys }));
  const client = createTestQueryClient({ meFromApi: keys !== undefined });
  seedPublicConfig(client, { crm_pipeline_enabled: input.on !== false });
  await renderWithQuery(<CrmSectionsScreen />, client);
  await screen.findByTestId('crm-section-pipeline');
  return client;
}

beforeEach(() => mockApi.reset());

test('the pipeline row chooses the stage source; lead statuses picked by default', async () => {
  await show();
  const row = screen.getByTestId('crm-section-pipeline');
  expect(await within(row).findByRole('radio', { name: S.custom })).toBeTruthy();
  expect(pill(S.leadStatus).props.accessibilityState).toMatchObject({ checked: true });
});

test('custom pipelines: PUT the source, then the public config and pipeline reads again', async () => {
  const client = await show();
  mockApi.onWrite(async () => ({ source: 'custom' }));
  const spy = jest.spyOn(client, 'invalidateQueries');
  await fireEvent.press(await screen.findByRole('radio', { name: S.custom }));
  await waitFor(() =>
    expect(mockApi.writes()).toEqual([{ method: 'PUT', path: SOURCE, body: { source: 'custom' } }]),
  );
  await waitFor(() => expect(spy).toHaveBeenCalledWith({ queryKey: PUBLIC_CONFIG_QUERY_KEY }));
  expect(spy).toHaveBeenCalledWith({ queryKey: ['crm', 'pipeline'] });
});

test('no usable pipeline: «مسارات مخصصة» is disabled with its reason beside it', async () => {
  await show({ view: aPipelinesView().empty().build() });
  expect(await screen.findByText(t.crm.pipeline.errors.pipeline_missing)).toBeTruthy();
  expect(pill(S.custom).props.accessibilityState).toMatchObject({ disabled: true });
});

test('a refused save says why', async () => {
  await show();
  mockApi.onWrite(async () => {
    throw new ApiError(409, { code: 'pipeline_missing' });
  });
  await fireEvent.press(await screen.findByRole('radio', { name: S.custom }));
  expect(await screen.findByText(t.crm.pipeline.errors.pipeline_missing)).toBeTruthy();
});

test('the section off: the fixed line, no source choice and no pipelines read', async () => {
  await show({ on: false });
  expect(
    screen.getByText(`${t.crmSections.colExtra}: ${t.crmSections.rows.pipeline.extra}`),
  ).toBeTruthy();
  expect(screen.queryByRole('radio', { name: S.custom })).toBeNull();
  expect(mockApi.reads().map((r) => r.path)).not.toContain('/crm/pipelines');
});

test('a section toggle also reads the public config again', async () => {
  const client = await show({ on: false });
  mockApi.answer('PUT', `${PATH}/inbox`, aCrmSectionsView(['inbox']));
  const spy = jest.spyOn(client, 'invalidateQueries');
  await fireEvent(
    screen.getByRole('switch', { name: t.crmSections.rows.inbox.name }),
    'valueChange',
    true,
  );
  await waitFor(() => expect(spy).toHaveBeenCalledWith({ queryKey: PUBLIC_CONFIG_QUERY_KEY }));
});

test('without settings.write the choice shows and cannot change', async () => {
  await show({ keys: ['settings.read', 'pipeline.read'] });
  const custom = await screen.findByRole('radio', { name: S.custom });
  expect(custom.props.accessibilityState).toMatchObject({ disabled: true });
  expect(pill(S.leadStatus).props.accessibilityState).toMatchObject({ disabled: true });
});
