import { replyWindow } from '@ab/shared';
import { shape, space, type, useNow, useTheme } from '@ab/mobile-kit';
import type { TextStyle, ViewStyle } from 'react-native';
import type { WindowHintProps } from '@/inbox/composer/ComposerBox/ComposerBox.types';
import { hintWords } from './window-hint.helpers';

const DOT = space[2];

/** The window by the server's clock (useNow), re-read each minute; never the phone's. */
export function useWindowHint({ thread }: WindowHintProps) {
  const { color } = useTheme();
  const words = hintWords(replyWindow(thread?.last_inbound_at ?? null, useNow().toISOString()));
  return {
    words,
    row: { flexDirection: 'row', alignItems: 'center', gap: space[1] } satisfies ViewStyle,
    dot: {
      width: DOT,
      height: DOT,
      borderRadius: shape.radius.pill,
      backgroundColor: words?.soon === true ? color.act : color.ok,
    } satisfies ViewStyle,
    text: {
      fontFamily: type.ui[400],
      fontSize: type.size['2xs'],
      color: color.ink2,
    } satisfies TextStyle,
  };
}
