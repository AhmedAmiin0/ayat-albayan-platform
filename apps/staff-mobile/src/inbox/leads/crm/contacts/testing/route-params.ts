import { useState } from 'react';

type Params = Readonly<Record<string, string | undefined>>;

interface ParamsHolder {
  params: Params;
  repaint: (next: Params) => void;
  /** Another route's params while that route has the focus; null while the screen has it. */
  focused: Params | null;
}

/**
 * expo-router's search params for a screen test: the screen's own navigation `setParams`
 * repaints it as the router does, so an id written to the route is read back on the next render.
 * The global `router.setParams` writes to whichever route has the focus.
 */
function routeParamsMock() {
  const holder: ParamsHolder = { params: {}, repaint: () => undefined, focused: null };
  const setParams = (patch: Params) => {
    holder.params = { ...holder.params, ...patch };
    holder.repaint(holder.params);
  };
  const setFocused = (patch: Params) => {
    if (holder.focused !== null) {
      holder.focused = { ...holder.focused, ...patch };
      return;
    }
    setParams(patch);
  };
  return {
    mockParams: holder,
    useLocalSearchParams: (): Params => {
      const [params, repaint] = useState(holder.params);
      holder.repaint = repaint;
      return params;
    },
    setParams,
    setFocused,
  };
}

/** The import screens' router: back and the params, nothing else is used. */
export function importRouterMock() {
  const params = routeParamsMock();
  return {
    mockParams: params.mockParams,
    useFocusEffect: () => undefined,
    useLocalSearchParams: params.useLocalSearchParams,
    useNavigation: () => ({ setParams: params.setParams }),
    router: {
      back: () => undefined,
      canDismiss: () => true,
      push: () => undefined,
      replace: () => undefined,
      setParams: params.setFocused,
    },
  };
}

/** The route's params a test starts from (before render) or reads after the screen wrote them. */
export const routeParams = (): ParamsHolder =>
  jest.requireMock<{ mockParams: ParamsHolder }>('expo-router').mockParams;
