import { useEffect, useRef } from 'react';
import { AccessibilityInfo } from 'react-native';
import type { AppTextNode } from '@ab/mobile-kit';

/** A ref whose node takes screen-reader focus on mount, so a mode change is announced. */
export function useFocusOnMount() {
  const ref = useRef<AppTextNode>(null);
  useEffect(() => {
    if (ref.current) AccessibilityInfo.sendAccessibilityEvent(ref.current, 'focus');
  }, []);
  return ref;
}
