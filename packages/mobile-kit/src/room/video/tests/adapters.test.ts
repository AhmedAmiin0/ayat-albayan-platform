import { VIDEO_TOPIC } from '@ab/shared/video';
import { fakePlatform } from '../../state/room-test-kit';
import { expoVideoPlayer, listenExpoVideo } from '../expo-video.adapter';
import { nativeVideoPort } from '../native-video.adapter';
import { fakeExpoPlayer } from './expo-player.mock';

jest.mock('expo-video', () => ({ useVideoPlayer: jest.fn(), VideoView: () => null }));

const TEACHER = { identity: 'teacher-1', role: 'teacher' as const };
const bytes = (value: unknown) => new TextEncoder().encode(JSON.stringify(value));

test('the video port sends and hears only its own topic', () => {
  const { client } = fakePlatform();
  const port = nativeVideoPort(client);
  port.send({ t: 'stop' }, ['guest-1']);
  expect(client.sendData).toHaveBeenCalledWith(bytes({ t: 'stop' }), {
    topic: VIDEO_TOPIC,
    to: ['guest-1'],
  });
  const heard = jest.fn();
  port.subscribe(heard);
  client.deliver({ bytes: bytes({ t: 'stop' }), topic: 'mushaf', from: TEACHER });
  client.deliver({ bytes: bytes({ t: 'stop' }), topic: VIDEO_TOPIC, from: TEACHER });
  expect(heard).toHaveBeenCalledTimes(1);
});

test('the expo-video port plays, pauses, seeks and reports its own controls', async () => {
  const player = fakeExpoPlayer();
  const port = expoVideoPlayer(player);
  const events = { onPlay: jest.fn(), onPause: jest.fn() };
  const off = listenExpoVideo(player, events);
  await expect(port.play()).resolves.toBe(true);
  port.seek(12);
  expect(port.position()).toBe(12);
  expect(port.playing()).toBe(true);
  port.pause();
  expect(events.onPlay).toHaveBeenCalledWith(0);
  expect(events.onPause).toHaveBeenCalledWith(12);
  off();
  await port.play();
  expect(events.onPlay).toHaveBeenCalledTimes(1);
});
