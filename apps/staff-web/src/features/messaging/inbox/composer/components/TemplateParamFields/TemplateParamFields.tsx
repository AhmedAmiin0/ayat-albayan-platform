import { Field, Input } from '@ab/web-kit';
import { paramFields } from '@/features/messaging/inbox/composer/lib/template-params';
import { ButtonField } from './ButtonField';
import { FreeText } from './FreeText';
import { flagged, paramView, slotError } from './param-fields';
import { TemplatePreview } from './TemplatePreview';
import type { TemplateParamFieldsProps } from './TemplateParamFields.types';

/**
 * {{1}}…{{3}} by their names, the meeting-link suffix, then the message as the guardian reads it.
 * A lesson time is read-only: it comes from the lesson picked above (rule 6).
 */
export function TemplateParamFields(props: TemplateParamFieldsProps) {
  const { template: tpl, values, missing, onChange } = props;
  const { url, free, preview, block } = paramView(tpl, values);
  const fields = paramFields(tpl).filter(({ slot }) => slot !== free);
  const edits = { values, missing, onChange };
  return (
    <>
      <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
        {free && <FreeText {...edits} tpl={tpl} slot={free} />}
        {fields.map(({ slot, label, fromLesson }) => (
          <Field
            key={slot}
            label={label}
            error={flagged(missing, slot, slotError(label, fromLesson))}
          >
            {(p) => (
              <Input
                {...p}
                readOnly={fromLesson}
                value={values[slot] ?? ''}
                onChange={(e) => onChange({ ...values, [slot]: e.target.value })}
              />
            )}
          </Field>
        ))}
        {url && <ButtonField {...edits} url={url} />}
      </div>
      <TemplatePreview block={block} preview={preview} />
    </>
  );
}
