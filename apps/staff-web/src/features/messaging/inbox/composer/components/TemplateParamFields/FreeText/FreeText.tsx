import { t } from '@ab/web-kit';
import { FreeTextField } from '@/features/messaging/inbox/composer/free-text';
import {
  flagged,
  requiredText,
} from '@/features/messaging/inbox/composer/components/TemplateParamFields/param-fields';
import type { FreeTextProps } from './FreeText.types';

/** A template whose variable is the staff's own free text. */
export function FreeText({ tpl, slot, values, missing, onChange }: FreeTextProps) {
  const error = flagged(missing, slot, requiredText(t.inbox.composer.freeText));
  return (
    <div className="sm:col-span-2">
      <FreeTextField
        {...{ body: tpl.body_ar, slot, value: values[slot] ?? '' }}
        error={error}
        onChange={(text) => onChange({ ...values, [slot]: text })}
      />
    </div>
  );
}
