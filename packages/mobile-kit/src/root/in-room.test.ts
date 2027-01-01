import { inRoom } from './in-room';

test('no cover hides a lesson’s room, its chat or a meeting’s room', () => {
  for (const path of ['/room/l1', '/room-chat/s1', '/meeting/m1']) expect(inRoom(path)).toBe(true);
});

test('any other screen may be covered', () => {
  for (const path of ['/', '/chat/s1', '/rooms', '/meetings/m1', '/more/live/meetings/m1'])
    expect(inRoom(path)).toBe(false);
});
