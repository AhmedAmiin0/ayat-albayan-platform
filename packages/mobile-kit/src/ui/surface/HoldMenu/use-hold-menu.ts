import { useState } from 'react';
import { type LayoutChangeEvent, useWindowDimensions } from 'react-native';
import { useA11yPref } from '../../primitives/use-a11y-pref';
import { holdColumn, holdTop } from './hold-menu.helpers';
import type { HoldMenuProps, HoldMenuView } from './HoldMenu.types';
import { holdTick } from './hold-tick';

export function useHoldMenu({ at, side, reactions }: HoldMenuProps): HoldMenuView {
  const [height, setHeight] = useState(0);
  const windowHeight = useWindowDimensions().height;
  const still = useA11yPref('reduceMotion');
  const top = holdTop({ at, height, windowHeight, lead: reactions !== undefined });
  return {
    column: holdColumn(top, side),
    measure: (e: LayoutChangeEvent) => setHeight(e.nativeEvent.layout.height),
    animation: still ? 'none' : 'fade',
    tick: holdTick,
  };
}
