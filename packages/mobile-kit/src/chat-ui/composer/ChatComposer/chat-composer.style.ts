import type { ViewStyle } from 'react-native';
import { shape, space, type Palette } from '../../../theme';

/** The box's share of the window it may grow to before its text scrolls inside. */
export const COMPOSER_MAX_SHARE = 0.3;

export const headRow: ViewStyle = { flexDirection: 'row', alignItems: 'center', gap: space[1] };
export const hintSlot: ViewStyle = { flex: 1, flexDirection: 'row', justifyContent: 'flex-end' };
export const toolsRow: ViewStyle = { flexDirection: 'row', alignItems: 'center' };
export const grow: ViewStyle = { flex: 1 };

/** Today's pill colours on the board's rounded box: the text row over the tools row. */
export const composerBox = (color: Palette): ViewStyle => ({
  borderRadius: shape.radius.lg,
  borderWidth: shape.stroke.thin,
  borderColor: color.ruleInput,
  backgroundColor: color.raised,
  paddingBottom: space[1] / 2,
});
