import { useState } from 'react';

type Params = Readonly<Record<string, string | undefined>>;

interface ParamsHolder {
  params: Params;
  repaint: (next: Params) => void;
}

/**
 * expo-router's search params for a screen test: `setParams` repaints the screen as the router
 * does, so an id written to the route is read back on the next render.
 */
function routeParamsMock() {
  const holder: ParamsHolder = { params: {}, repaint: () => undefined };
  return {
    mockParams: holder,
    useLocalSearchParams: (): Params => {
      const [params, setParams] = useState(holder.params);
      holder.repaint = setParams;
      return params;
    },
    setParams: (patch: Params) => {
      holder.params = { ...holder.params, ...patch };
      holder.repaint(holder.params);
    },
  };
}

/** The import screens' router: back and the params, nothing else is used. */
export function importRouterMock() {
  const params = routeParamsMock();
  return {
    mockParams: params.mockParams,
    useFocusEffect: () => undefined,
    useLocalSearchParams: params.useLocalSearchParams,
    router: {
      back: () => undefined,
      canDismiss: () => true,
      push: () => undefined,
      replace: () => undefined,
      setParams: params.setParams,
    },
  };
}

/** The route's params a test starts from (before render) or reads after the screen wrote them. */
export const routeParams = (): ParamsHolder =>
  jest.requireMock<{ mockParams: ParamsHolder }>('expo-router').mockParams;
