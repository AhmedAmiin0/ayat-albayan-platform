import type { TemplateView } from '@ab/shared';
import type {
  ParamSlot,
  ParamValues,
} from '@/features/messaging/inbox/composer/lib/template-params';

export interface FreeTextProps {
  tpl: TemplateView;
  slot: ParamSlot;
  values: ParamValues;
  missing: readonly string[];
  onChange: (next: ParamValues) => void;
}
