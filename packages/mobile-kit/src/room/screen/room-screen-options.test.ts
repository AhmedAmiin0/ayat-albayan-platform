import { ROOM_CHAT_SCREEN, ROOM_SCREEN } from './room-screen-options';

test('the room covers the tabs and no swipe leaves it', () => {
  expect(ROOM_SCREEN).toEqual({ presentation: 'fullScreenModal', gestureEnabled: false });
});

test('the chat opened from the room is a sheet over it', () => {
  expect(ROOM_CHAT_SCREEN).toEqual({ presentation: 'modal' });
});
