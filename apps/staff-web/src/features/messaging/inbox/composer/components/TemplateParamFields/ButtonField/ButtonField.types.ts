import type { ParamValues } from '@/features/messaging/inbox/composer/lib/template-params';

export interface ButtonFieldProps {
  /** The button's link with {{1}} where the typed suffix goes. */
  url: string;
  values: ParamValues;
  missing: readonly string[];
  onChange: (next: ParamValues) => void;
}
