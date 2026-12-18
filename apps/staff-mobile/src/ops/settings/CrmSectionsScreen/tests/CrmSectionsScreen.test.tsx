import { ApiError } from '@ab/client-core';
import { fireEvent, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { CRM_SECTIONS } from '@ab/settings';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { CrmSectionsScreen } from '@/ops/settings/CrmSectionsScreen';
import { aCrmSectionsView, mockApi, PATH } from './crm-sections.testing';

jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => true, replace: jest.fn(), push: jest.fn() },
}));

const W = t.crmSections;
const toggle = (section: (typeof CRM_SECTIONS)[number]) =>
  screen.getByRole('switch', { name: W.rows[section].name });

beforeEach(() => mockApi.reset());

test('ten switches, every one off, with the board wording', async () => {
  mockApi.answer('GET', PATH, aCrmSectionsView());
  await renderWithQuery(<CrmSectionsScreen />);
  expect(await screen.findByText(W.summaryNone)).toBeTruthy();
  expect(screen.getByText(W.title)).toBeTruthy();
  expect(screen.getByText(W.lead)).toBeTruthy();
  for (const section of CRM_SECTIONS) {
    expect(toggle(section).props.value).toBe(false);
    expect(screen.getByText(W.rows[section].desc)).toBeTruthy();
  }
});

test('a toggle sends PUT /admin/crm/sections/<section> with the switch, and the summary follows', async () => {
  mockApi.answer('GET', PATH, aCrmSectionsView());
  mockApi.answer('PUT', `${PATH}/pipeline`, aCrmSectionsView(['pipeline']));
  await renderWithQuery(<CrmSectionsScreen />);
  await screen.findByText(W.summaryNone);
  await fireEvent(toggle('pipeline'), 'valueChange', true);
  const some = W.summarySome.replace('{count}', '1').replace('{total}', '10');
  expect(await screen.findByText(some)).toBeTruthy();
  expect(mockApi.writes()).toEqual([
    { method: 'PUT', path: `${PATH}/pipeline`, body: { on: true } },
  ]);
  expect(toggle('pipeline').props.value).toBe(true);
});

test('a locked channel cannot be toggled and reads «غير متصل»', async () => {
  mockApi.answer('GET', PATH, aCrmSectionsView());
  await renderWithQuery(<CrmSectionsScreen />);
  await screen.findByText(W.summaryNone);
  expect(toggle('instagram').props.disabled).toBe(true);
  expect(toggle('messenger').props.disabled).toBe(true);
  expect(toggle('inbox').props.disabled).toBe(false);
  expect(screen.getAllByText(W.states.locked)).toHaveLength(2);
});

test('a refused save is said in words', async () => {
  mockApi.answer('GET', PATH, aCrmSectionsView());
  mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'crm_channel_not_connected' })));
  await renderWithQuery(<CrmSectionsScreen />);
  await screen.findByText(W.summaryNone);
  await fireEvent(toggle('inbox'), 'valueChange', true);
  expect(await screen.findByText(W.errors.crm_channel_not_connected)).toBeTruthy();
});

test('settings.read alone: the switches show and cannot change', async () => {
  mockApi.onRead(async ({ path }) =>
    path === '/auth/me' ? { role: 'admin', permissions: ['settings.read'] } : aCrmSectionsView(),
  );
  await renderWithQuery(<CrmSectionsScreen />, createTestQueryClient({ meFromApi: true }));
  await screen.findByText(W.summaryNone);
  for (const section of CRM_SECTIONS) expect(toggle(section).props.disabled).toBe(true);
});
