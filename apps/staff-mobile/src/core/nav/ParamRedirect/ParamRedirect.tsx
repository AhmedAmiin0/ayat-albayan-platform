import { Redirect } from 'expo-router';
import type { ParamRedirectProps } from './ParamRedirect.types';
import { useParamRedirect } from './use-param-redirect';

/** An old path (a push or a link in the wild) forwarded to its new home, keeping its id. */
export function ParamRedirect(props: ParamRedirectProps) {
  const href = useParamRedirect(props);
  return <Redirect href={href} />;
}
