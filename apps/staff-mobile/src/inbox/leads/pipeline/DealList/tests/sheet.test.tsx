import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { PipelineAt } from '@/inbox/leads/pipeline/testing/pipeline-at';
import {
  answerDeals,
  CONTACT,
  DEAL,
  dealBoardOf,
  dealClient,
  PIPELINE,
  SECOND,
} from '@/inbox/leads/pipeline/testing/deal-test-kit';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() }, useFocusEffect: jest.fn() }));

const D = t.crm.pipeline.deals;
const FOUND = { id: CONTACT(1), name: 'عميل تجريبي', phone: '+966500006501' };

async function openSheet(found = [FOUND]) {
  answerDeals(mockApi, dealBoardOf([]));
  mockApi.answer('GET', '/crm/pipeline/contacts', { items: found });
  await renderWithQuery(<PipelineAt switcher={null} />, dealClient());
  await fireEvent.press(await screen.findByRole('button', { name: D.new }));
  return screen.getByTestId('deal-sheet');
}
const save = (sheet: ReturnType<typeof screen.getByTestId>) =>
  fireEvent.press(within(sheet).getByRole('button', { name: D.save }));
const creates = () => mockApi.writes().filter((w) => w.path === '/crm/pipeline/deals');

beforeEach(() => mockApi.reset());

test('a contact, a title and a stage: one create, then the sheet closes and says so', async () => {
  const sheet = await openSheet();
  await fireEvent.changeText(within(sheet).getByLabelText(D.contactSearch), 'عميل');
  await waitFor(() =>
    expect(mockApi.reads().map((r) => r.path)).toContain(
      '/crm/pipeline/contacts?q=%D8%B9%D9%85%D9%8A%D9%84',
    ),
  );
  await fireEvent.press(await within(sheet).findByRole('radio', { name: FOUND.name }));
  await fireEvent.changeText(within(sheet).getByLabelText(D.title), '  باقة الأخوين ');
  await fireEvent.press(within(sheet).getByRole('radio', { name: 'عرض السعر' }));
  mockApi.onWrite(async () => ({ deal_id: DEAL(9), stage_id: SECOND, moved: true }));
  await save(sheet);
  await waitFor(() =>
    expect(creates().map((w) => w.body)).toEqual([
      { pipeline_id: PIPELINE, stage_id: SECOND, contact_id: CONTACT(1), title: 'باقة الأخوين' },
    ]),
  );
  expect(
    await screen.findByText(D.saved.replace('{title}', '\u2068باقة الأخوين\u2069')),
  ).toBeTruthy();
  expect(screen.queryByTestId('deal-sheet')).toBeNull();
});

test('no contact found says so', async () => {
  const sheet = await openSheet([]);
  expect(await within(sheet).findByText(D.noContact)).toBeTruthy();
});

test('nothing picked and no title: the field errors, nothing is sent', async () => {
  const sheet = await openSheet();
  await save(sheet);
  expect(within(sheet).getByText(D.contactRequired)).toBeTruthy();
  expect(within(sheet).getByText(D.titleRequired)).toBeTruthy();
  expect(creates()).toEqual([]);
});

test('a failed save keeps the sheet open with its own words (404: the contact went)', async () => {
  const sheet = await openSheet();
  await fireEvent.press(await within(sheet).findByRole('radio', { name: FOUND.name }));
  await fireEvent.changeText(within(sheet).getByLabelText(D.title), 'باقة');
  mockApi.onWrite(async () => {
    throw new ApiError(404, { code: 'contact_not_found' });
  });
  await save(sheet);
  expect(await within(sheet).findByText(D.contactGone)).toBeTruthy();
  expect(screen.getByTestId('deal-sheet')).toBeTruthy();
});

test('the title field takes at most 60 characters', async () => {
  const sheet = await openSheet();
  expect(within(sheet).getByLabelText(D.title).props.maxLength).toBe(60);
});
