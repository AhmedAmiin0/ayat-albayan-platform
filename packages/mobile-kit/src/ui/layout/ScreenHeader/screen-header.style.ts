import type { TextStyle, ViewStyle } from 'react-native';
import { type } from '../../../theme';

/** Every screen and sheet title at h4 (20pt): one header pattern, so the content starts higher. */
export const TITLE = type.size.h4;

export const ROW: ViewStyle = {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 12,
};

export const SUBTITLE: TextStyle = {
  fontFamily: type.ui[500],
  fontSize: type.size.xs,
  lineHeight: type.lineHeight(type.size.xs, true),
  fontVariant: ['tabular-nums'],
};

export const COUNT: TextStyle = {
  fontFamily: type.ui[500],
  fontSize: type.size.sm,
  fontVariant: ['tabular-nums'],
};
