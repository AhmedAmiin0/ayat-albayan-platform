import type { PressableStateCallbackType } from 'react-native';
import { Spinner } from '../../Spinner';
import { PauseIcon } from '../../../icons/PauseIcon';
import { PlayIcon } from '../../../icons/PlayIcon';
import { GLYPH, glyphOf, voiceButtonStyle } from '../voice-button.helpers';

const state = (pressed: boolean): PressableStateCallbackType => ({ pressed });
const props = { label: 'play', onPress: () => undefined };

test('busy wins over playing; otherwise playing shows pause and idle shows play', () => {
  expect(glyphOf({ ...props, busy: true, playing: true })).toBe('busy');
  expect(glyphOf({ ...props, busy: false, playing: true })).toBe('pause');
  expect(glyphOf({ ...props, busy: false, playing: false })).toBe('play');
  expect(GLYPH).toEqual({ busy: Spinner, pause: PauseIcon, play: PlayIcon });
});

test('a pressed button darkens and shrinks; at rest it keeps the brand fill', () => {
  const style = voiceButtonStyle({ lapisHover: 'hover', lapisFill: 'fill' });
  expect(style(state(true)).backgroundColor).toBe('hover');
  expect(style(state(false))).toMatchObject({ backgroundColor: 'fill', transform: [{ scale: 1 }] });
});
