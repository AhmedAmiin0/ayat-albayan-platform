import { StyleSheet } from 'react-native';

/** The spinner and the failure line sit in the middle of the photo's area. */
export const CENTER = {
  ...StyleSheet.absoluteFill,
  alignItems: 'center',
  justifyContent: 'center',
} as const;
