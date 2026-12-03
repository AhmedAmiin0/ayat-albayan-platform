import { useLocalSearchParams } from 'expo-router';
import type { ParamRedirectProps } from './ParamRedirect.types';

/** The new path: the base plus the carried param, when the old path had one. */
export function useParamRedirect({ base, param }: ParamRedirectProps): string {
  const params = useLocalSearchParams<Record<string, string>>();
  const value = param ? params[param] : undefined;
  return value ? `${base}/${encodeURIComponent(value)}` : base;
}
