import type { TemplateView } from '@ab/shared';
import type { ParamValues } from '@/features/messaging/inbox/composer/lib/template-params';

export interface TemplateParamFieldsProps {
  template: TemplateView;
  values: ParamValues;
  /** Slots to flag as required (after a send attempt). */
  missing: readonly string[];
  onChange: (next: ParamValues) => void;
}
