import { takeHandoff } from '@ab/mobile-kit/room';
import { ApiError } from '@ab/mobile-kit';
import { enterRoom } from './enter-room';

const mockJoin = jest.fn();
jest.mock('@/portal', () => ({ portalSend: { join: (b: unknown) => mockJoin(b) } }));
const mockPush = jest.fn();
jest.mock('expo-router', () => ({ router: { push: (h: unknown) => mockPush(h) } }));
let mockRunning = false;
jest.mock('@ab/mobile-kit/room', () => ({
  ...jest.requireActual('@ab/mobile-kit/room'),
  backToRunningRoom: () => mockRunning,
}));

const S = '11111111-1111-4111-8111-111111111111';
const L = '22222222-2222-4222-8222-222222222222';
const link = { studentId: S, lessonId: L };
const ended = (reopen_until: string | null) =>
  new ApiError(410, { code: 'lesson_ended', reopen_until });

beforeEach(() => {
  jest.clearAllMocks();
  takeHandoff({ kind: 'lesson', id: L });
});

test('a joined lesson opens its room with the token in memory', async () => {
  mockJoin.mockResolvedValue({ url: 'wss://lk', token: 'tok', room: `lesson-${L}`, role: 'guest' });
  await enterRoom(link);
  expect(mockPush).toHaveBeenCalledWith(`/room/${L}?student=${S}`);
  expect(takeHandoff({ kind: 'lesson', id: L })).toMatchObject({ token: 'tok' });
});

test('ended for everyone while it may still reopen: the room opens, its ended screen retries', async () => {
  mockJoin.mockRejectedValue(ended('2999-01-01T00:00:00.000Z'));
  await enterRoom(link);
  expect(mockPush).toHaveBeenCalledWith(`/room/${L}?student=${S}`);
  expect(takeHandoff({ kind: 'lesson', id: L })).toBeNull();
});

test('ended after the lesson time: the refusal shows under the button, as before', async () => {
  mockJoin.mockRejectedValue(ended(null));
  await expect(enterRoom(link)).rejects.toBeInstanceOf(ApiError);
  expect(mockPush).not.toHaveBeenCalled();
});

test('in the lesson already: back to its room, with no second join or room', async () => {
  mockRunning = true;
  await enterRoom(link);
  mockRunning = false;
  expect(mockJoin).not.toHaveBeenCalled();
  expect(mockPush).not.toHaveBeenCalled();
});

describe('what happened while the join was on its way', () => {
  const answered = { url: 'wss://lk', token: 'tok', room: `lesson-${L}`, role: 'guest' };
  const joinDuring = (happens: () => void) =>
    mockJoin.mockImplementation(async () => {
      happens();
      return answered;
    });
  const expectDropped = () => {
    expect(mockJoin).toHaveBeenCalledTimes(1);
    expect(mockPush).not.toHaveBeenCalled();
    expect(takeHandoff({ kind: 'lesson', id: L })).toBeNull();
  };
  afterEach(() => {
    mockRunning = false;
  });

  test('its screen was left: no room over the next one, and no token handed over', async () => {
    let front = true;
    joinDuring(() => {
      front = false;
    });
    await enterRoom(link, () => front);
    expectDropped();
  });

  test('its screen is still in front: the room opens', async () => {
    joinDuring(() => undefined);
    await enterRoom(link, () => true);
    expect(mockPush).toHaveBeenCalledWith(`/room/${L}?student=${S}`);
  });

  test('another room opened: back to it, and no token handed over', async () => {
    joinDuring(() => {
      mockRunning = true;
    });
    await enterRoom(link);
    expectDropped();
  });
});
