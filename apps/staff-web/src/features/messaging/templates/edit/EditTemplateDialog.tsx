import type { TemplateView } from '@ab/shared';
import { useId, useState } from 'react';
import { FormAlert, Dialog, t } from '@ab/web-kit';
import { SaveActions } from '@/features/messaging/templates/create/SaveActions';
import { editErrorText } from './edit-api';
import type { TemplateListMode as EditMode } from '@ab/client-core';
import { canSave, editState } from './edit-state';
import { EditNotes } from './EditNotes';
import { TemplateEditForm } from './TemplateEditForm';
import { useEditTemplate } from './use-edit-template';

const S = t.templates.edit;

export interface EditTemplateDialogProps {
  tpl: TemplateView;
  mode: EditMode;
  onSaved: (tpl: TemplateView) => void;
  onClose: () => void;
}

/** Save is disabled while Meta would refuse (under review, or the next edit not open yet). */
export function EditTemplateDialog({ tpl, mode, onSaved, onClose }: EditTemplateDialogProps) {
  const formId = useId();
  // Meta's limits read once, when the dialog opens.
  const [now] = useState(() => new Date());
  const state = editState(tpl, now);
  const save = useEditTemplate(onSaved);
  const busy = save.isPending;
  const actions = (
    <SaveActions
      formId={formId}
      busy={busy}
      label={S.save}
      disabled={!canSave(state)}
      onClose={onClose}
    />
  );
  return (
    <Dialog title={`${S.title} «${tpl.key}»`} onClose={onClose} actions={actions} wide>
      <div className="grid gap-5">
        <EditNotes state={state} />
        <TemplateEditForm
          formId={formId}
          tpl={tpl}
          bound={state.bound}
          repliesOnly={mode === 'author'}
          onSave={(input) => save.mutate({ mode, key: tpl.key, input })}
        />
        {save.isError && <FormAlert>{editErrorText(save.error)}</FormAlert>}
      </div>
    </Dialog>
  );
}
