import { DESCRIPTION_MAX } from '@ab/settings';
import { Dialog, Field, controlClass, t, cn } from '@ab/web-kit';
import { DescriptionActions } from './DescriptionActions';
import type { DescriptionEditorProps } from './DescriptionEditor.types';
import { DescriptionExtras } from './DescriptionExtras';
import { useDescriptionEditor } from './use-description-editor';

const d = t.settingsValues.describe;

/** Arabic description editor, at most 500 characters with a live count; restore once edited. */
export function DescriptionEditor(props: DescriptionEditorProps) {
  const { target, entry, onClose } = props;
  const editor = useDescriptionEditor(props);
  const { formId, saving } = editor;
  return (
    <Dialog
      layout="center"
      title={d.title}
      glyph={{ tone: 'neutral', shape: 'hollow' }}
      description={d.intro.replace('{name}', target.label)}
      onClose={onClose}
      hint={d.note}
      actions={<DescriptionActions formId={formId} saving={saving} onClose={onClose} />}
    >
      <form id={formId} className="grid gap-3" onSubmit={editor.submit} noValidate>
        <Field label={d.label} hint={editor.count} error={editor.error} required>
          {(control) => (
            <textarea
              {...control}
              dir="rtl"
              lang="ar"
              rows={4}
              maxLength={DESCRIPTION_MAX}
              value={editor.text}
              disabled={saving}
              onChange={(e) => editor.setText(e.target.value)}
              className={cn(controlClass, 'field-sizing-content min-h-28 py-2 leading-relaxed')}
            />
          )}
        </Field>
        <DescriptionExtras
          edited={entry.descriptionEdited}
          saving={saving}
          onRestore={editor.restore}
          alert={editor.alert}
        />
      </form>
    </Dialog>
  );
}
