import { View } from 'react-native';
import { space, useTheme } from '../../../../theme';
import { aBookPage } from '../testing';
import { MarkedPage } from './MarkedPage';

const yellow = {
  id: 'c9',
  kind: 'highlight',
  x: 0.1,
  y: 0.1,
  w: 0.8,
  h: 0.04,
  color: 'yellow',
} as const;
const wide = aBookPage()
  .with({ w: 2000, h: 1200, marks: [yellow] })
  .build();

/**
 * A tall page with one ring of each kind (mistake solid, tajweed dashed, note dotted) and a pink
 * band, and a wide page with a yellow band, in RTL and LTR, in the current scheme (flip the device
 * to dark: the page itself stays light). The page has no motion and no control.
 */
export function MarkedPageShowcase() {
  const { color } = useTheme();
  return (
    <View style={{ gap: space[4], padding: space[4], backgroundColor: color.margin }}>
      <MarkedPage page={aBookPage().build()} />
      <View testID="showcase-ltr" style={{ direction: 'ltr' }}>
        <MarkedPage page={wide} />
      </View>
    </View>
  );
}
