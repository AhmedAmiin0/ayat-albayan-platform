import { useState } from 'react';
import {
  useWindowDimensions,
  type LayoutChangeEvent,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { space, type, useTheme } from '../../../../theme';
import { useA11yPref } from '../../../../ui/primitives/use-a11y-pref';

const BODY_PAD = space[2];

export function useFullScreenEditor() {
  const { color } = useTheme();
  const { height } = useWindowDimensions();
  const still = useA11yPref('reduceMotion');
  const [body, setBody] = useState(height);
  return {
    color,
    animation: still ? ('none' as const) : ('slide' as const),
    maxHeight: body - BODY_PAD * 2,
    onBodyLayout: (e: LayoutChangeEvent) => setBody(e.nativeEvent.layout.height),
    frame: { flex: 1 } satisfies ViewStyle,
    page: { flex: 1, backgroundColor: color.raised } satisfies ViewStyle,
    head: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space[2],
      padding: space[3],
      borderBottomWidth: 1,
      borderBottomColor: color.rule,
    } satisfies ViewStyle,
    title: {
      flex: 1,
      fontFamily: type.ui[600],
      fontSize: type.size.base,
      color: color.ink,
    } satisfies TextStyle,
    body: { flex: 1, padding: BODY_PAD } satisfies ViewStyle,
    foot: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      padding: space[3],
      borderTopWidth: 1,
      borderTopColor: color.rule,
    } satisfies ViewStyle,
  };
}
