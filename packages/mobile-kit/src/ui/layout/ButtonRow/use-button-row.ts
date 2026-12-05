import { Children, isValidElement, useState, type ReactNode } from 'react';
import { useWindowDimensions } from 'react-native';
import { rowFits } from '../row-fit';
import { GAP, hasIcon, labelOf } from './button-row-items';
import type { ButtonRowView } from './ButtonRow.types';

export function useButtonRow(children: ReactNode): ButtonRowView {
  const { fontScale } = useWindowDimensions();
  const [width, setWidth] = useState(0);
  const items = Children.toArray(children).filter(isValidElement);
  const fits = rowFits({
    width,
    labels: items.map(labelOf),
    fontScale,
    gap: GAP,
    icons: items.filter(hasIcon).length,
  });
  return { items, fits, onLayout: (e) => setWidth(e.nativeEvent.layout.width) };
}
