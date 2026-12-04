import type { ScrollViewProps } from 'react-native';
import { KeyboardScroll } from '@ab/mobile-kit';

export const keyboardScroll = (scroll: ScrollViewProps) => <KeyboardScroll {...scroll} />;
