import { fireEvent, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { MINE, REPLIES } from '@/inbox/saved-replies/testing/fixtures';
import { SavedRepliesSheet } from '@/inbox/saved-replies/components/SavedRepliesSheet/SavedRepliesSheet';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
const mockUpload = jest.fn();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@ab/mobile-kit/lib/http/supabase', () => ({
  supabase: { storage: { from: () => ({ uploadToSignedUrl: mockUpload }) } },
}));
jest.mock('@/inbox/composer/send-file', () => ({
  ...jest.requireActual('@/inbox/composer/send-file'),
  pickChatFile: jest.fn(),
}));

const onPick = jest.fn();
async function openMine() {
  await renderWithQuery(<SavedRepliesSheet onClose={jest.fn()} onPick={onPick} />);
  await screen.findByRole('button', { name: 'ترحيب' });
  await fireEvent.press(screen.getByRole('button', { name: t.savedReplies.manage }));
}
const field = (label: string) => screen.getByLabelText(label);

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.onRead(() => REPLIES);
  mockApi.onWrite(() => MINE);
  mockUpload.mockResolvedValue({ data: {}, error: null });
});

test('«رد جديد»: title, text with a placeholder pill, saved as her own reply', async () => {
  await openMine();
  await fireEvent.press(screen.getByRole('button', { name: t.savedReplies.add }));
  await fireEvent.changeText(field(t.savedReplies.fieldTitle), ' متابعة الدفع ');
  await fireEvent.changeText(field(t.savedReplies.fieldBody), 'أهلًا ');
  await fireEvent.press(screen.getByRole('button', { name: t.savedReplies.placeholders.name }));
  expect(field(t.savedReplies.fieldBody).props.value).toBe('أهلًا {name}');
  await fireEvent.press(screen.getByRole('button', { name: t.common.save }));
  expect(mockApi.writes()).toContainEqual({
    method: 'POST',
    path: '/saved-replies',
    body: { scope: 'mine', title: 'متابعة الدفع', body: 'أهلًا {name}', attachment: null },
  });
  expect(await screen.findByText('متابعة')).toBeTruthy();
  expect(onPick).not.toHaveBeenCalled();
});

test('delete asks first, then removes her reply', async () => {
  mockApi.onWrite(() => undefined);
  await openMine();
  await fireEvent.press(
    screen.getByRole('button', { name: t.savedReplies.deleteReply.replace('{title}', MINE.title) }),
  );
  await fireEvent.press(screen.getByRole('button', { name: t.savedReplies.deleteYes }));
  expect(mockApi.writes()).toContainEqual({
    method: 'DELETE',
    path: `/saved-replies/${MINE.id}`,
    body: undefined,
  });
});

test('the pick list is clean: add / edit / delete only behind «إدارة», and only for her own', async () => {
  await renderWithQuery(<SavedRepliesSheet onClose={jest.fn()} onPick={onPick} />);
  await screen.findByRole('button', { name: 'ترحيب' });
  await fireEvent.press(screen.getByRole('tab', { name: t.savedReplies.tabMine }));
  expect(screen.getByRole('button', { name: 'متابعة' })).toBeTruthy();
  expect(screen.queryByRole('button', { name: t.savedReplies.add })).toBeNull();
  expect(
    screen.queryByRole('button', { name: t.savedReplies.editReply.replace('{title}', MINE.title) }),
  ).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: t.savedReplies.manage }));
  expect(
    screen.queryByRole('button', { name: t.savedReplies.deleteReply.replace('{title}', 'ترحيب') }),
  ).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: t.savedReplies.manageDone }));
  expect(screen.getByRole('tab', { name: t.savedReplies.tabShared })).toBeTruthy();
});

test('empty: the one-line hint to type «/» in the message box', async () => {
  mockApi.onRead(() => []);
  await renderWithQuery(<SavedRepliesSheet onClose={jest.fn()} onPick={onPick} />);
  expect(await screen.findByText(t.savedReplies.slashHint)).toBeTruthy();
  expect(screen.getByText(t.savedReplies.emptyShared)).toBeTruthy();
});
