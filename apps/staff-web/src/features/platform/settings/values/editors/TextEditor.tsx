import { SETTING_FIELD_OF, settingDef } from '@ab/settings';
import { Input, t } from '@ab/web-kit';
import { str } from '@/features/platform/settings/registry-form/settings-form';
import { useValues } from '@/features/platform/settings/values/values-context';
import { editorAria, phonePreview } from './editor-input';
import { denseClass, type EditorProps } from './editor-props';

const PHONE_INPUT = { type: 'tel', dir: 'ltr', inputMode: 'tel' } as const;
const TEXT_INPUT = { type: 'text' } as const;

/** Free text, or an E.164 phone (`type=tel`, LTR) with the form it will be saved in (rule 7). */
export function TextEditor({ settingKey, ids, sheet }: EditorProps) {
  const api = useValues();
  const def = settingDef(settingKey);
  const field = SETTING_FIELD_OF[settingKey];
  const value = str(api.drafts.form(settingKey), field);
  const error = api.error(settingKey);
  const phone = def.type === 'e164';
  const previewId = `${ids.editor}-preview`;
  const preview = phonePreview(value, phone);
  return (
    <span className="grid gap-1">
      <Input
        id={ids.editor}
        {...(phone ? PHONE_INPUT : TEXT_INPUT)}
        aria-labelledby={ids.label}
        {...editorAria({ settingKey, ids, error, extra: preview !== null && previewId })}
        disabled={api.status(settingKey).state === 'saving'}
        value={value}
        onChange={(e) => api.drafts.edit(settingKey, { [field]: e.target.value })}
        className={denseClass(sheet, 'w-[220px]')}
      />
      {preview && (
        <small id={previewId} className="text-2xs text-ink-3">
          {t.settingsValues.phonePreview.split('{phone}')[0]}
          <bdi dir="ltr">{preview}</bdi>
        </small>
      )}
    </span>
  );
}
