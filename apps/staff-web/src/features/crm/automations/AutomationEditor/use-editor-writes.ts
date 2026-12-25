import { useAutomationWrite } from '@ab/client-core';
import { t } from '@ab/web-kit';
import { automationErrorText, automationWrites } from '@/features/crm/automations/api';
import type { EditorWritesInput } from './AutomationEditor.types';

const w = t.crm.automations;

/** The id, version and state every write sends (409 when another write came first). */
const NONE = { id: '', version: 0, state: 'off' as const };
const askOf = ({ detail }: EditorWritesInput) => detail ?? NONE;

/** Save, publish and the switch; the notice and the error of the last one. */
export function useEditorWrites(input: EditorWritesInput) {
  const save = useAutomationWrite(automationWrites.save);
  const publish = useAutomationWrite(automationWrites.publish);
  const flip = useAutomationWrite(automationWrites.setState);
  const { id, version, state } = askOf(input);
  const onSave = () => {
    const draft = input.draft.draft;
    if (draft !== null)
      save.mutate({ id, body: { version, draft } }, { onSuccess: input.draft.reset });
  };
  const notices: [boolean, string][] = [
    [save.isSuccess, w.saved],
    [publish.isSuccess, w.published],
  ];
  return {
    onSave,
    onPublish: () => publish.mutate({ id, body: { version } }),
    onSwitch: (on: boolean) =>
      flip.mutate({ id, body: { from: state, to: on ? 'on' : 'off', version } }),
    busy: [save, publish, flip].some((m) => m.isPending),
    notice: notices.find(([hit]) => hit)?.[1] ?? null,
    error: automationErrorText([save, publish, flip].find((m) => m.error !== null)?.error),
  };
}
