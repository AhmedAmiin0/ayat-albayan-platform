import { DESCRIPTION_MAX } from '@ab/settings';
import { Dialog, Field, controlClass, t, cn } from '@ab/web-kit';
import { DescriptionActions } from './DescriptionActions';
import type { DescriptionEditorProps } from './DescriptionEditor.types';
import { DescriptionExtras } from './DescriptionExtras';
import { useDescriptionEditor } from './use-description-editor';

/** Arabic description editor, at most 500 characters with a live count; restore once edited. */
export function DescriptionEditor(props: DescriptionEditorProps) {
  const editor = useDescriptionEditor(props);
  return (
    <Dialog
      layout="center"
      title={t.settingsValues.describe.title}
      glyph={{ tone: 'neutral', shape: 'hollow' }}
      description={t.settingsValues.describe.intro.replace('{name}', props.target.label)}
      onClose={props.onClose}
      hint={t.settingsValues.describe.note}
      actions={
        <DescriptionActions formId={editor.formId} saving={editor.saving} onClose={props.onClose} />
      }
    >
      <form id={editor.formId} className="grid gap-3" onSubmit={editor.submit} noValidate>
        <Field
          label={t.settingsValues.describe.label}
          hint={editor.count}
          error={editor.error}
          required
        >
          {(control) => (
            <textarea
              {...control}
              dir="rtl"
              lang="ar"
              rows={4}
              maxLength={DESCRIPTION_MAX}
              value={editor.text}
              disabled={editor.saving}
              onChange={(e) => editor.setText(e.target.value)}
              className={cn(controlClass, 'field-sizing-content min-h-28 py-2 leading-relaxed')}
            />
          )}
        </Field>
        <DescriptionExtras
          edited={props.entry.descriptionEdited}
          saving={editor.saving}
          onRestore={editor.restore}
          alert={editor.alert}
        />
      </form>
    </Dialog>
  );
}
