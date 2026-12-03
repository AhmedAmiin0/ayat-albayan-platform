import { Button, t } from '@ab/web-kit';
import type { EditorActionsProps } from './EditorActions.types';

export function EditorActions({ formId, busy, onClose }: EditorActionsProps) {
  return (
    <>
      <Button type="button" variant="ghost" onClick={onClose}>
        {t.common.cancel}
      </Button>
      <Button type="submit" form={formId} disabled={busy}>
        {t.common.save}
      </Button>
    </>
  );
}
