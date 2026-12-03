import { Field, Input, Ltr, t } from '@ab/web-kit';
import {
  buttonLink,
  flagged,
  requiredText,
} from '@/features/messaging/inbox/composer/components/TemplateParamFields/param-fields';
import type { ButtonFieldProps } from './ButtonField.types';

/** The meeting-link suffix, with the link it makes under it. */
export function ButtonField({ url, values, missing, onChange }: ButtonFieldProps) {
  return (
    <Field
      label={t.inbox.composer.button}
      error={flagged(missing, 'button', requiredText(t.inbox.composer.button))}
    >
      {(p) => (
        <>
          <Input
            {...p}
            dir="ltr"
            value={values.button ?? ''}
            onChange={(e) => onChange({ ...values, button: e.target.value })}
          />
          <p className="text-xs text-ink-3">
            {t.inbox.composer.buttonUrl.replace('{url}', '')}
            <Ltr className="[overflow-wrap:anywhere]">{buttonLink(url, values.button)}</Ltr>
          </p>
        </>
      )}
    </Field>
  );
}
