import type { TemplateView } from '@ab/shared';

export interface TemplatePickProps {
  value: string;
  approved: TemplateView[];
  onPick: (key: string) => void;
}
