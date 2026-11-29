import { I18nManager } from 'react-native';

export const mirrored = () => ({ transform: [{ scaleX: I18nManager.isRTL ? -1 : 1 }] });
