import { useState } from 'react';
import { Animated, PanResponder, useWindowDimensions } from 'react-native';
import { useA11yPref } from '@ab/mobile-kit';
import { dragClaims, dragCloses, dragOffset } from '@/inbox/saved-replies/quick-list/sheet-drag';
import type { ReplySheetFrameProps } from './ReplySheetFrame.types';
import { SHEET_LAYOUT, sheetLook } from './sheet-look';

export function useReplySheetFrame(props: ReplySheetFrameProps) {
  const { onClose, children, tall = false, name } = props;
  const { height } = useWindowDimensions();
  const still = useA11yPref('reduceMotion');
  const [y] = useState(() => new Animated.Value(0));
  const back = () => Animated.spring(y, { toValue: 0, useNativeDriver: true }).start();
  const pan = PanResponder.create({
    onMoveShouldSetPanResponder: (_e, g) => dragClaims(g.dy, g.dx),
    onPanResponderMove: (_e, g) => y.setValue(dragOffset(g.dy)),
    onPanResponderRelease: (_e, g) => (dragCloses(g.dy, g.vy) ? onClose() : back()),
    onPanResponderTerminate: () => back(),
  });
  const look = sheetLook(tall, name);
  return {
    onClose,
    children,
    layout: SHEET_LAYOUT,
    y,
    pan,
    look,
    animation: still ? ('none' as const) : ('slide' as const),
    sheetHeight: Math.round(height * look.ratio),
  };
}
