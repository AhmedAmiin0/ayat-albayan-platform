import type { ComponentType } from 'react';
import type { PressableStateCallbackType, ViewStyle } from 'react-native';
import { shape, type Palette } from '../../../theme';
import { pressScale } from '../../../ui/primitives/Button';
import type { ChatIconProps } from '../../icons/IconLine';
import { PauseIcon } from '../../icons/PauseIcon';
import { PlayIcon } from '../../icons/PlayIcon';
import { Spinner } from '../Spinner';
import type { Glyph, VoiceButtonProps } from './VoiceButton.types';

export function glyphOf({ busy, playing }: VoiceButtonProps): Glyph {
  if (busy) return 'busy';
  return playing ? 'pause' : 'play';
}

export const GLYPH: Record<Glyph, ComponentType<ChatIconProps>> = {
  busy: Spinner,
  pause: PauseIcon,
  play: PlayIcon,
};

export const voiceButtonStyle =
  (color: Pick<Palette, 'lapisHover' | 'lapisFill'>) =>
  ({ pressed }: PressableStateCallbackType): ViewStyle => ({
    width: shape.control.touch,
    height: shape.control.touch,
    borderRadius: shape.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: pressed ? color.lapisHover : color.lapisFill,
    transform: [{ scale: pressScale(pressed, false) }],
  });
