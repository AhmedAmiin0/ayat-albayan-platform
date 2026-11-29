import type { Theme } from '../../../theme';

/**
 * What every native host takes from the app's theme: the scheme the user picked (Appearance), not
 * the device's, and the brand fill as the seed, so Material 3 / SwiftUI tint what they draw in the
 * same green as the React Native buttons.
 */
export const hostThemeOf = ({ name, color }: Pick<Theme, 'name' | 'color'>) => ({
  colorScheme: name,
  seedColor: color.lapisFill,
});
