import { fireEvent, screen } from '@testing-library/react-native';
import * as Sharing from 'expo-sharing';
import { t } from '@ab/mobile-kit';
import { thread, uid } from '@/inbox/shared/thread-fixtures';
import { renderShare, TEACHER } from '@/inbox/thread/share/screen/share-testing';
import { readable } from '@/inbox/screens/privacy.helpers';
import { mockCall } from '@ab/testing/mock-call';

// docs/71 §2: a teacher's chats are keyed by an opaque ref; a chat without a name is who it is.
const REF = `t_${'s'.repeat(43)}`;
const unnamed = {
  ...thread,
  phone_e164: REF,
  display_name: null,
  lead_id: null,
  guardian_id: uid('g1'),
};

jest.mock('expo-sharing', () => ({
  getSharedPayloads: jest.fn(),
  getResolvedSharedPayloadsAsync: jest.fn(),
  clearSharedPayloads: jest.fn(),
}));
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
const mockReplace = jest.fn();
jest.mock('expo-router', () => ({
  router: { replace: (h: unknown) => mockReplace(h), back: jest.fn(), canDismiss: () => false },
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.onRead(async ({ path }) =>
    path.startsWith('/threads') ? { items: [unnamed], total: 1, page: 1, pageSize: 25 } : null,
  );
  jest.mocked(Sharing.getSharedPayloads).mockReturnValue([{ value: 'hi', shareType: 'text' }]);
});

test('a teacher picks a nameless chat by who it is and opens it by its ref', async () => {
  await renderShare({ mode: TEACHER });
  const row = await screen.findByRole('checkbox', { name: t.inbox.kind.guardian });
  await fireEvent.press(row);
  expect(readable()).not.toContain('sss');
  await fireEvent.press(screen.getByText(t.inbox.share.openChat));
  expect(mockReplace).toHaveBeenCalledWith(`/teacher/chats/${REF}`);
});
