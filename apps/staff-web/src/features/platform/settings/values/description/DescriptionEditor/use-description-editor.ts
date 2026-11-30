import { DESCRIPTION_MAX } from '@ab/settings';
import { useId, useState, type SubmitEvent } from 'react';
import { t } from '@ab/web-kit';
import { useDescriptionSave } from '@/features/platform/settings/values/description/use-description-save';
import type { DescriptionEditorProps } from './DescriptionEditor.types';
import { saveAlert } from './owner-refused';

const d = t.settingsValues.describe;

export function useDescriptionEditor({ target, start, onClose, onDone }: DescriptionEditorProps) {
  const [text, setText] = useState(start);
  const [tried, setTried] = useState(false);
  const save = useDescriptionSave(target);
  const empty = text.trim() === '';
  const send = (value: string | null, message: string) =>
    save.mutate(value, {
      onSuccess: () => {
        onDone(message);
        onClose();
      },
    });
  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    setTried(true);
    if (empty) return;
    if (text.trim() === start.trim()) {
      onClose();
      return;
    }
    send(text.trim(), d.saved);
  };
  return {
    formId: useId(),
    text,
    setText,
    saving: save.isPending,
    submit,
    restore: () => send(null, d.restored),
    count: d.count.replace('{n}', String(text.length)).replace('{max}', String(DESCRIPTION_MAX)),
    error: tried && empty ? d.required : undefined,
    alert: saveAlert(save.isError, save.error),
  };
}
