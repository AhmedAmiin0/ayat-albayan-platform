import { CommonActions } from 'expo-router/react-navigation';
import { barRoutes } from '../bar-routes';
import type { TabRouteItem, TabRoutesProps } from './TabRoutes.types';

type Route = TabRoutesProps['state']['routes'][number];

const pressOf =
  ({ state, navigation }: TabRoutesProps, route: Route) =>
  () => {
    const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
    const open = route.key === state.routes[state.index]?.key;
    if (open || event.defaultPrevented) return;
    navigation.dispatch({ ...CommonActions.navigate(route), target: state.key });
  };

/**
 * One item per drawn route; the lit one may differ from the open route when that route lives
 * `under` a tab. Tabs.Screen is made from `tabs`, so the filter only narrows the type.
 */
export function tabRouteItems(props: TabRoutesProps): TabRouteItem[] {
  const { state, tabs } = props;
  const bar = barRoutes({ routes: state.routes, index: state.index, tabs });
  return bar.routes.flatMap((route, position) => {
    const tab = tabs.find((item) => item.name === route.name);
    const focused = position === bar.index;
    return tab ? [{ key: route.key, tab, focused, onPress: pressOf(props, route) }] : [];
  });
}
