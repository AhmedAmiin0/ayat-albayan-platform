import { fireEvent, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { mockCall } from '@ab/testing/mock-call';
import { GroupSection } from '@/booking/group/GroupPanel/GroupSection';
import { CHAT_PHONE, omar, row, sami } from '@/booking/testing/group';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const ownChild = row({ id: 'd1000000-0000-4000-8000-000000000001', name: 'سارة', guardian_phone: CHAT_PHONE });
const page = (items: unknown[]) => ({ items, total: items.length, page: 1, pageSize: 25 });
const add = (name: string) => `${t.booking.addToLesson} — ${name}`;

async function render(members = [omar]) {
  const props = { chatPhone: CHAT_PHONE, members, onAdd: jest.fn(), onRemove: jest.fn() };
  await renderWithQuery(<GroupSection {...props} />);
  return props;
}

async function search(text: string) {
  const field = screen.getByLabelText(t.booking.searchStudents);
  await fireEvent.changeText(field, text);
  await fireEvent(field, 'submitEditing');
}

beforeEach(() => {
  mockApi.reset('read');
  mockApi.onRead(() => Promise.resolve(page([ownChild, row()])));
});

test('the hint shows and nothing is fetched before a search', async () => {
  await render();
  expect(screen.getByText(t.booking.groupHint)).toBeTruthy();
  expect(mockApi.reads()).toEqual([]);
});

test('a search lists only other families’ children, each with «أضف إلى الحلقة»', async () => {
  const props = await render([]);
  await search(' سا ');
  await fireEvent.press(await screen.findByRole('button', { name: add('سامي') }));
  expect(mockApi.reads()).toContainEqual(
    expect.objectContaining({ method: 'GET', path: '/students?search=%D8%B3%D8%A7&page=1&pageSize=25' }),
  );
  expect(screen.queryByText('سارة')).toBeNull();
  expect(props.onAdd).toHaveBeenCalledWith(sami);
});

test('nothing to add says so', async () => {
  mockApi.onRead(() => Promise.resolve(page([ownChild])));
  await render([]);
  await search('سارة');
  expect(await screen.findByText(t.common.notFound)).toBeTruthy();
});

test('an added child shows its family and can be taken out again', async () => {
  const props = await render([omar]);
  expect(screen.getByText(`${t.booking.otherFamily} · ${omar.guardianName}`)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: `${t.booking.removeFromLesson} — ${omar.name}` }));
  expect(props.onRemove).toHaveBeenCalledWith(omar.id);
});
