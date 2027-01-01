import type { PortalLesson } from '@ab/shared';
import { QueryClient } from '@tanstack/react-query';
import { lesson } from '@/portal/portal.fixtures';
import { joinFromChat } from '@/chat/FamilyChatScreen/chat-join.helpers';
import { STUDENT } from './family-chat.fixtures';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ router: { push: (href: unknown) => mockPush(href) } }));
const mockBack = jest.fn();
jest.mock('@ab/mobile-kit/room', () => ({
  ...jest.requireActual('@ab/mobile-kit/room'),
  backToRunningRoom: () => mockBack(),
}));
const mockRead = jest.fn();
jest.mock('@/portal', () => ({
  ...jest.requireActual('@/portal'),
  freshLesson: () => mockRead(),
}));

const LESSON = lesson(new Date('2026-12-18T14:00:00.000Z'), -10);
const enter = jest.fn(async () => undefined);
let front = true;
const join = async () =>
  joinFromChat({
    ...{ client: new QueryClient(), studentId: STUDENT, lessonId: LESSON.id },
    ...{ enter, here: () => front },
  });
/** What happens on the phone while the lesson is being read. */
const meanwhile = (happens: () => void, read: PortalLesson | null = LESSON) =>
  mockRead.mockImplementation(async () => {
    happens();
    return read ?? undefined;
  });

beforeEach(() => {
  jest.clearAllMocks();
  mockBack.mockReturnValue(false);
  front = true;
});

test('still in the chat when the lesson is read: it is entered', async () => {
  meanwhile(() => undefined);
  await join();
  expect(enter).toHaveBeenCalledWith(LESSON);
});

test.each([
  ['a lesson that can be entered', LESSON],
  ['a lesson that is not listed', null],
])('the chat left before %s is read: nothing opens over the next screen', async (_name, read) => {
  meanwhile(() => {
    front = false;
  }, read);
  await join();
  expect(enter).not.toHaveBeenCalled();
  expect(mockPush).not.toHaveBeenCalled();
  expect(mockBack).toHaveBeenCalledTimes(1);
});

test('a room opened while the lesson was read: back to that room, no second one', async () => {
  meanwhile(() => mockBack.mockReturnValue(true));
  await join();
  expect(mockBack).toHaveBeenCalledTimes(2);
  expect(enter).not.toHaveBeenCalled();
  expect(mockPush).not.toHaveBeenCalled();
});
