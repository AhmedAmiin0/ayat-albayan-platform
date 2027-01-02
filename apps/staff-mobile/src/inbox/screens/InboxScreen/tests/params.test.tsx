import { fireEvent, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { routeParams } from '@/inbox/leads/crm/contacts/testing/route-params';
import { renderWithQuery } from '@/test/query';
import { InboxScreen } from '@/inbox/screens/InboxScreen/InboxScreen';
import {
  answerPipeline,
  boardOf,
  pipelineClient,
} from '@/inbox/leads/pipeline/testing/pipeline-test-kit';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () =>
  jest
    .requireActual('@/inbox/leads/crm/contacts/testing/route-params')
    .screenRouterMock({ push: jest.fn(), dismissTo: jest.fn() }),
);

const P = t.crm.pipeline;
const tab = (name: string) => screen.getByRole('tab', { name });

async function show(params: Record<string, string>, keys = ['pipeline.read', 'inbox.read']) {
  routeParams().params = params;
  routeParams().focused = null;
  answerPipeline(mockApi, boardOf([]));
  mockApi.answer('GET', '/chat-lists', []);
  await renderWithQuery(<InboxScreen />, pipelineClient({ inbox: false, keys }));
}

beforeEach(() => mockApi.reset());

test('?view=pipeline opens the pipeline', async () => {
  await show({ view: 'pipeline' });
  expect(await screen.findByRole('header', { name: P.title })).toBeTruthy();
  expect(tab(P.title).props.accessibilityState).toMatchObject({ selected: true });
});

test.each([
  ['unknown', { view: 'board' }],
  ['not open to this role', { view: 'leads' }],
])('a view that is %s: the first open view', async (_label, params) => {
  await show(params);
  expect(await screen.findByRole('tab', { name: t.inbox.title })).toBeTruthy();
  expect(tab(t.inbox.title).props.accessibilityState).toMatchObject({ selected: true });
});

test("a pick is written to the screen's own params, not the focused route's", async () => {
  await show({});
  await fireEvent.press(await screen.findByRole('tab', { name: P.title }));
  expect(routeParams().params).toEqual({ view: 'pipeline' });
  expect(await screen.findByRole('header', { name: P.title })).toBeTruthy();
});

test('a stage pick on the pipeline is written to the params', async () => {
  await show({ view: 'pipeline' });
  const lost = await screen.findByRole('tab', { name: new RegExp(t.enums.leadStatus.lost) });
  await fireEvent.press(lost);
  expect(routeParams().params).toMatchObject({ view: 'pipeline', stage: 'lost' });
  expect(
    screen.getByRole('tab', { name: new RegExp(t.enums.leadStatus.lost) }).props.accessibilityState,
  ).toMatchObject({ selected: true });
});
