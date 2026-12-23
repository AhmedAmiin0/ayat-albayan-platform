import { router } from 'expo-router';
import { tapRouter } from './tap-route';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), dismissTo: jest.fn() } }));
let mockRunning = false;
jest.mock('@ab/mobile-kit/room', () => ({ backToRunningRoom: () => mockRunning }));

const ROOM = '/room/lesson/5a000000-0000-4000-8000-000000000002';

/** The root stack with these routes, the last on top. */
const navWith = (...names: string[]) => ({
  isReady: () => true,
  getRootState: () => ({
    routes: [{ name: '__root', state: { routes: names.map((name) => ({ name })) } }],
  }),
  addListener: () => () => undefined,
});

beforeEach(() => jest.clearAllMocks());

test('a ring tapped while a room runs deeper in the stack returns to it, never a second room', () => {
  mockRunning = true;
  tapRouter(navWith('(tabs)', 'room/[kind]/[id]', 'teacher/report')).open(ROOM);
  mockRunning = false;
  expect(router.push).not.toHaveBeenCalled();
});

test('with no room open, the ring opens the lesson room', () => {
  tapRouter(navWith('(tabs)')).open(ROOM);
  expect(router.push).toHaveBeenCalledWith(ROOM, { withAnchor: true });
});

test('another push is not sent to the room', () => {
  mockRunning = true;
  tapRouter(navWith('(tabs)', 'teacher/report')).open('/teacher/today');
  mockRunning = false;
  expect(router.push).toHaveBeenCalledWith('/teacher/today', { withAnchor: true });
});

test('a ring tapped while in the room is not replayed once that room is left', () => {
  let listener: () => void = () => undefined;
  let names = ['(tabs)', 'room/[kind]/[id]'];
  const nav = {
    isReady: () => true,
    getRootState: () => ({
      routes: [{ name: '__root', state: { routes: names.map((name) => ({ name })) } }],
    }),
    addListener: (_type: 'state', l: () => void) => {
      listener = l;
      return () => undefined;
    },
  };
  tapRouter(nav).open(ROOM);
  names = ['(tabs)'];
  listener();
  expect(router.push).not.toHaveBeenCalled();
});
