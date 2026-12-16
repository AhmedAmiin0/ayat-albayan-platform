import { evolutionConfigSchema, type NumberView } from '@ab/shared';
import { screen } from '@testing-library/react-native';
import { pathKey, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { createTestQueryClient } from '@/test/query';
import { renderWithQuery } from '@/test/query';
import { numbers } from './numbers-fixtures';
import { NumberRow } from './NumberRow';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

beforeEach(() => {
  mockApi.reset();
  mockApi.answer('GET', '/admin/meta-apps', []);
});

const n = t.numbers;
const [main] = numbers;
if (!main) throw new Error('fixture needs a number');

const evolution: NumberView = {
  ...main,
  provider: 'evolution',
  phone_number_id: 'academy-staff',
  evolution: {
    mode: 'baileys',
    auto_sends: false,
    state: 'open',
    state_at: null,
    config: evolutionConfigSchema.parse({}),
    sync: null,
    hook_url: null,
  },
};

test('the row names its driver; a manager gets the Facebook settings picker', async () => {
  await renderWithQuery(<NumberRow number={main} />);
  expect(screen.getByText(`${n.fields.provider}: ${n.provider.meta}`)).toBeTruthy();
  expect(await screen.findByRole('radio', { name: t.metaApps.picker.none })).toBeTruthy();
  expect(screen.queryAllByRole('button')).toHaveLength(0);
});

test('without numbers.manage the row is read-only', async () => {
  const client = createTestQueryClient();
  client.setQueryData(pathKey('/auth/me'), { role: 'admin', permissions: ['settings.read'] });
  await renderWithQuery(<NumberRow number={main} />, client);
  const none = `${t.metaApps.picker.label}: ${t.metaApps.picker.none}`;
  expect(await screen.findByText(none)).toBeTruthy();
  expect(screen.queryAllByRole('radio')).toHaveLength(0);
});

test('an Evolution number reads «Evolution»', async () => {
  await renderWithQuery(<NumberRow number={evolution} />);
  expect(screen.getByText(`${n.fields.provider}: ${n.provider.evolution}`)).toBeTruthy();
});
