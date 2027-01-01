import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

/** The time an iOS sheet takes to slide away. */
const SLIDE_MS = Platform.OS === 'ios' ? 350 : 0;

/**
 * iOS presents one sheet at a time: a wanted sheet shows at once when none is up, and otherwise
 * only when the one before it has slid away. Null while nothing shows.
 */
export function useOneSheet<T extends string>(wanted: T | null): T | null {
  const [up, setUp] = useState<T | null>(null);
  const isFree = up === null || up === wanted;
  useEffect(() => {
    const timer = setTimeout(() => setUp(wanted), isFree ? 0 : SLIDE_MS);
    return () => clearTimeout(timer);
  }, [wanted, isFree]);
  return isFree ? wanted : null;
}
