import { Redirect, useLocalSearchParams } from 'expo-router';
import type { ParamRedirectProps } from './ParamRedirect.types';

/** An old path (a push or a link in the wild) forwarded to its new home, keeping its id. */
export function ParamRedirect({ base, param }: ParamRedirectProps) {
  const params = useLocalSearchParams<Record<string, string>>();
  const value = param ? params[param] : undefined;
  return <Redirect href={value ? `${base}/${encodeURIComponent(value)}` : base} />;
}
