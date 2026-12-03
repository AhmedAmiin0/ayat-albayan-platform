import { I18nManager, useWindowDimensions } from 'react-native';
import { useTheme } from '../../../theme';
import { BAR_HEIGHT, BAR_SIDE, barBottom } from '../../layout/tab-bar-inset';
import { useA11yPref } from '../../primitives/use-a11y-pref';
import { barRoutes } from '../bar-routes';
import { usePillOffset } from '../use-pill-offset';
import { useReportBarHeight } from '../use-report-bar-height';
import { capsuleSurface } from './capsule-surface';
import type { GlassTabBarInput } from './GlassTabBar.types';

export function useGlassTabBar({ state, insets, tabs }: GlassTabBarInput) {
  const { color, glass } = useTheme();
  const width = useWindowDimensions().width;
  const opaque = useA11yPref('reduceTransparency');
  const reduceMotion = useA11yPref('reduceMotion');
  const bottom = barBottom(insets.bottom);
  const bar = barRoutes({ routes: state.routes, index: state.index, tabs });
  const tabWidth = (width - 2 * BAR_SIDE - 8) / bar.routes.length;
  const x = usePillOffset({ index: bar.index, tabWidth, rtl: I18nManager.isRTL, reduceMotion });
  useReportBarHeight(bottom + BAR_HEIGHT);
  const sheen = glass.sheen;
  const surface = capsuleSurface({ opaque, color, glass });
  return { bottom, tabWidth, x, sheen, surface };
}
