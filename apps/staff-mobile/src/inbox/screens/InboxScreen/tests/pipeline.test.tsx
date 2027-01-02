import { screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { TreeBaseProvider } from '@/core/nav/tree-base';
import { renderWithQuery } from '@/test/query';
import { InboxScreen } from '@/inbox/screens/InboxScreen/InboxScreen';
import {
  answerPipeline,
  boardOf,
  pipelineClient,
} from '@/inbox/leads/pipeline/testing/pipeline-test-kit';
import { routeParams } from '@/inbox/leads/crm/contacts/testing/route-params';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  ...jest
    .requireActual('@/inbox/leads/crm/contacts/testing/route-params')
    .screenRouterMock({ push: jest.fn() }),
  useFocusEffect: jest.fn(),
}));
beforeEach(() => {
  routeParams().params = {};
});

const P = t.crm.pipeline;
const pill = () => screen.queryByRole('tab', { name: P.title });

async function show(input: { base: '' | '/sales'; keys: string[]; on?: boolean }) {
  answerPipeline(mockApi, boardOf([]));
  const role = input.base === '' ? 'admin' : 'sales';
  const client = pipelineClient({ on: input.on ?? true, inbox: false, role, keys: input.keys });
  await renderWithQuery(
    <TreeBaseProvider value={input.base}>
      <InboxScreen />
    </TreeBaseProvider>,
    client,
  );
}

beforeEach(() => mockApi.reset());

describe.each(['', '/sales'] as const)('tree %j', (base) => {
  test('pipeline.read alone: the pipeline view, no switcher', async () => {
    await show({ base, keys: ['pipeline.read'] });
    expect(await screen.findByRole('header', { name: P.title })).toBeTruthy();
    expect(pill()).toBeNull();
  });

  test('pipeline.read and inbox.read: the chats first, the pipeline in the switcher', async () => {
    await show({ base, keys: ['pipeline.read', 'inbox.read'] });
    const tab = await screen.findByRole('tab', { name: P.title });
    expect(tab.props.accessibilityState).toMatchObject({ selected: false });
  });

  test('inbox.read alone: no pipeline pill', async () => {
    await show({ base, keys: ['inbox.read'] });
    await screen.findByRole('header', { name: t.nav.conversations });
    expect(pill()).toBeNull();
  });

  test('the switch off: no pipeline pill, whatever the keys', async () => {
    await show({ base, keys: ['pipeline.read', 'inbox.read'], on: false });
    await screen.findByRole('header', { name: t.nav.conversations });
    expect(pill()).toBeNull();
  });
});
