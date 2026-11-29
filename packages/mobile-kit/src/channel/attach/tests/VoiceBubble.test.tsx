import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';
import {
  ChannelMediaContext,
  type ChannelMediaPort,
  type ChannelVoiceStatus,
} from '../../media-port';
import { VoiceBubble } from '../VoiceBubble';

const URL = 'https://files.example.org/v.m4a';
const openUrl = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
const bubble = (port: ChannelMediaPort, onLongPress?: () => void) =>
  render(
    <ChannelMediaContext value={port}>
      <VoiceBubble id="v1" url={URL} durationMs={65_000} onLongPress={onLongPress} />
    </ChannelMediaContext>,
  );
const fakePlayer = () => {
  const reports: ((s: ChannelVoiceStatus) => void)[] = [];
  const player = { toggle: jest.fn(), seek: jest.fn(), release: jest.fn() };
  const playVoice = jest.fn((input: { onStatus: (s: ChannelVoiceStatus) => void }) => {
    reports.push(input.onStatus);
    return player;
  });
  return { player, playVoice, report: (s: ChannelVoiceStatus) => reports.at(-1)?.(s) };
};

beforeEach(() => openUrl.mockClear());

test('the note shows its length and plays through the app’s player', async () => {
  const fake = fakePlayer();
  await bubble({ playVoice: fake.playVoice });
  expect(screen.getByText('1:05')).toBeTruthy();
  await fireEvent.press(screen.getByLabelText(/تشغيل/));
  expect(fake.player.toggle).toHaveBeenCalled();
  await act(async () => fake.report({ playing: true, positionMs: 13_000, durationMs: 65_000 }));
  expect(screen.getByText('0:13')).toBeTruthy();
});

test('without a player in the app the note opens in the phone’s own', async () => {
  await bubble({});
  await fireEvent.press(screen.getByLabelText(/تشغيل/));
  expect(openUrl).toHaveBeenCalledWith(URL);
});

test('a long press on the play button opens the message menu', async () => {
  const onLongPress = jest.fn();
  await bubble({}, onLongPress);
  await fireEvent(screen.getByRole('button', { name: /رسالة صوتية/ }), 'longPress');
  expect(onLongPress).toHaveBeenCalledTimes(1);
});
