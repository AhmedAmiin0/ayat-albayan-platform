import { act, fireEvent, screen, within } from '@testing-library/react-native';
import { router } from 'expo-router';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { TreeBaseProvider } from '@/core/nav/tree-base';
import { renderWithQuery, seedPublicConfig } from '@/test/query';
import { CrmChatBar } from '@/inbox/leads/crm/CrmChatBar';
import { crmScope } from '@/inbox/leads/crm/crm-scope';
import {
  answerCrm,
  CHAT_ID,
  crmClient,
  openFromList,
} from '@/inbox/leads/crm/testing/crm-test-kit';
import { PHONE } from '@/inbox/leads/crm/contacts/testing/contacts-test-kit';
import { dealsOfChat, PIPELINE, SECOND } from '@/inbox/leads/pipeline/testing/deal-test-kit';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), dismissTo: jest.fn() },
  useFocusEffect: jest.fn(),
}));

const D = t.crm.pipeline.deals;
const S = t.crm.inbox.screen;
const OF_CHAT = `/crm/pipeline/deals?conversation=${CHAT_ID}`;

interface Open {
  role?: 'admin' | 'sales' | 'teacher';
  keys?: string[];
  source?: 'lead_status' | 'custom';
  on?: boolean;
  base?: '' | '/sales';
}

async function openContact({
  role = 'admin',
  keys,
  source = 'custom',
  on = true,
  base = '',
}: Open) {
  openFromList(PHONE);
  const client = crmClient({ role, keys });
  seedPublicConfig(client, {
    crm_inbox_enabled: true,
    crm_pipeline_enabled: on,
    crm_pipeline_source: source,
  });
  await renderWithQuery(
    <TreeBaseProvider value={base}>
      <CrmChatBar thread={PHONE} lessons={[]} />
    </TreeBaseProvider>,
    client,
  );
  await fireEvent.press(await screen.findByRole('button', { name: S.contactTitle }));
  return screen.getByTestId('crm-contact');
}
const dealReads = () => mockApi.reads().filter((r) => r.path.startsWith('/crm/pipeline/deals'));

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
  crmScope.getState().clear();
  answerCrm(mockApi);
  mockApi.answer('GET', '/crm/pipeline/deals', dealsOfChat(['باقة الأخوين', 'ب'.repeat(60)]));
});
afterEach(() => jest.useRealTimers());

test('a title hidden for its number reads as a hidden title, on its row and its button', async () => {
  mockApi.answer('GET', '/crm/pipeline/deals', dealsOfChat([null]));
  const block = await within(await openContact({})).findByTestId('crm-deals');
  expect(await within(block).findByText(D.hiddenTitle)).toBeTruthy();
  expect(within(block).getByRole('button', { name: `${D.open}: ${D.hiddenTitle}` })).toBeTruthy();
});

test.each(['admin', 'sales'] as const)(
  '%s on custom pipelines: each deal with its stage and owner',
  async (role) => {
    const sheet = await openContact({ role });
    const block = await within(sheet).findByTestId('crm-deals');
    expect(within(block).getByText(D.block)).toBeTruthy();
    expect(await within(block).findByText('باقة الأخوين')).toBeTruthy();
    expect(within(block).getByText('ب'.repeat(60))).toBeTruthy();
    expect(within(block).getAllByText(/عرض السعر/)).toHaveLength(2);
    expect(within(block).getByText(/أنا نفسي/)).toBeTruthy();
    expect(within(block).getByText(new RegExp(t.crm.pipeline.owner.none))).toBeTruthy();
    expect(dealReads().map((r) => r.path)).toEqual([OF_CHAT]);
  },
);

test.each([
  ['lead statuses as the source', { source: 'lead_status' as const }],
  ['the pipeline section off', { on: false }],
  ['no contacts.read', { keys: ['inbox.read', 'pipeline.read', 'pipeline.move'] }],
  ['a teacher', { role: 'teacher' as const }],
])('%s: no deals block and no deal read', async (_label, open) => {
  const sheet = await openContact(open);
  expect(within(sheet).getByTestId('crm-identity')).toBeTruthy();
  expect(within(sheet).queryByTestId('crm-deals')).toBeNull();
  expect(dealReads()).toEqual([]);
});

test('no deals: says so', async () => {
  mockApi.answer('GET', '/crm/pipeline/deals', dealsOfChat([]));
  const sheet = await openContact({});
  expect(await within(sheet).findByText(D.none)).toBeTruthy();
});

test.each([
  ['', '/inbox'],
  ['/sales', '/sales/inbox'],
] as const)(
  'tree %j: «open in the pipeline» closes the sheet, then goes back to the pipeline',
  async (base, pathname) => {
    const sheet = await openContact({ base });
    const open = await within(sheet).findAllByRole('button', { name: new RegExp(D.open) });
    jest.useFakeTimers();
    await fireEvent.press(open[0] ?? sheet);
    expect(screen.queryByTestId('crm-contact')).toBeNull();
    expect(router.dismissTo).not.toHaveBeenCalled();
    await act(() => jest.advanceTimersByTimeAsync(400));
    expect(router.dismissTo).toHaveBeenCalledWith({
      pathname,
      params: { view: 'pipeline', pipeline: PIPELINE, stage: SECOND, owner: 'all' },
    });
    expect(router.push).not.toHaveBeenCalled();
  },
);
