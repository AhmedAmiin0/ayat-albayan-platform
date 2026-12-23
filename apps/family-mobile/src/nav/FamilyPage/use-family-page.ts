import { space, usePullRefresh, useTabBarInset } from '@ab/mobile-kit';
import { use } from 'react';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import type { FamilyPageProps } from './FamilyPage.types';

const END_PAD = space[5];

/**
 * In a tab the Screen pads for the floating bar; a page pushed over the tabs has no bar, and the
 * Screen keeps only the top edge, so it pads for the system navigation bar or home indicator.
 */
export function useFamilyPage(onRefresh: FamilyPageProps['onRefresh']) {
  const pull = usePullRefresh(onRefresh);
  const inTabs = useTabBarInset() > 0;
  const bottom = use(SafeAreaInsetsContext)?.bottom ?? 0;
  return { pull, endPad: END_PAD + (inTabs ? 0 : bottom) };
}
