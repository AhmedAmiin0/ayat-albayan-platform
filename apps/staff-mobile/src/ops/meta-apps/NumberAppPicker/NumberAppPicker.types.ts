import type { NumberView } from '@ab/shared';

export interface NumberAppPickerProps {
  number: Pick<NumberView, 'id' | 'provider' | 'meta_app_id'>;
}
