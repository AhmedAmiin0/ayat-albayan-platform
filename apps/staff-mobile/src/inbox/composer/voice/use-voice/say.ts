import { AccessibilityInfo } from 'react-native';

export const say = (text: string) => AccessibilityInfo.announceForAccessibility(text);
