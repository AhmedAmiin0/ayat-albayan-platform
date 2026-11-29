import { Platform } from 'react-native';

const LIQUID_GLASS_IOS = 26;

/** iOS 26 has the system's Liquid Glass; older iOS and Android keep the drawn fills. */
export const liquidGlassReady = (): boolean =>
  Platform.OS === 'ios' && Number.parseInt(Platform.Version, 10) >= LIQUID_GLASS_IOS;
