import type { TabItem } from '../AppNativeTabs';

export interface BarRoute {
  key: string;
  name: string;
}

export interface BarInput<R extends BarRoute> {
  routes: readonly R[];
  index: number;
  tabs: readonly TabItem[];
}

export interface BarRoutes<R extends BarRoute> {
  routes: readonly R[];
  /** Position of the lit tab among `routes`. */
  index: number;
}
