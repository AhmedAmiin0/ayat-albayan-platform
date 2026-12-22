import { localDateIn } from '@ab/time';
import { useViewerTz } from '@/core/lib/clock/viewer-tz';
import { fieldValueInput } from './field-value-input.helpers';
import type { FieldValueInputProps } from './FieldValueInput.types';

/** How the value is entered, and today on the server's clock for an empty date. */
export function useFieldValueInput(props: FieldValueInputProps) {
  const tz = useViewerTz();
  const now = props.serverNow;
  return {
    ...fieldValueInput(props),
    opensOn: now === null ? undefined : localDateIn(new Date(now), tz),
  };
}
