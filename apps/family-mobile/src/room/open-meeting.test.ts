import { router } from 'expo-router';
import { Linking } from 'react-native';
import { openMeeting } from './open-meeting';

jest.mock('expo-router', () => ({ router: { navigate: jest.fn() } }));
let mockRunning = false;
jest.mock('@ab/mobile-kit/room', () => ({
  ...jest.requireActual('@ab/mobile-kit/room'),
  backToRunningRoom: () => mockRunning,
}));

const S = '11111111-1111-4111-8111-111111111111';
const M = '33333333-3333-4333-8333-333333333333';
const open = { studentId: S, meetingId: M };
const openURL = jest.spyOn(Linking, 'openURL');

beforeEach(() => {
  jest.clearAllMocks();
  openURL.mockResolvedValue(true);
  mockRunning = false;
});

test('rooms in the app: the meeting’s own screen, by navigate so a second tap adds none', () => {
  openMeeting({ ...open, inApp: true });
  expect(router.navigate).toHaveBeenCalledWith(`/meeting/${M}?student=${S}`);
  expect(openURL).not.toHaveBeenCalled();
});

test('over a running room it returns to that room, never a second', () => {
  mockRunning = true;
  openMeeting({ ...open, inApp: true });
  expect(router.navigate).not.toHaveBeenCalled();
});

test('no room in the app: the child’s chat on the family web; a failed open is quiet', () => {
  openURL.mockRejectedValue(new Error('no browser'));
  openMeeting({ ...open, inApp: false });
  expect(openURL).toHaveBeenCalledWith(`https://family.ayatalbayan.com/children/${S}?tab=chat`);
  expect(router.navigate).not.toHaveBeenCalled();
});
