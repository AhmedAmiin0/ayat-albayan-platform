import { Button, Dialog, GrowingField, t } from '@ab/web-kit';
import type { FullScreenEditorProps } from './FullScreenEditor.types';
import { caretToEnd } from './full-screen-editor.helpers';

/**
 * The same draft in a tall panel (a full-screen sheet on phones) for a long reply: the same keys
 * send, shrink goes back to the chat, and only the panel's body scrolls.
 */
export function FullScreenEditor({ field, formId, send, onClose }: FullScreenEditorProps) {
  const { label, value, onChange, onKeyDown, placeholder } = field;
  return (
    <Dialog
      title={t.crm.inbox.composer.expand}
      onClose={onClose}
      wide
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t.crm.inbox.composer.collapse}
          </Button>
          <Button type="submit" form={formId} disabled={send.disabled} aria-busy={send.busy}>
            {send.label ?? t.crm.inbox.composer.send}
          </Button>
        </>
      }
    >
      <GrowingField
        data-autofocus
        onFocus={caretToEnd}
        {...{ label, value, onChange, onKeyDown, placeholder }}
        className="min-h-60 rounded-md border border-input bg-popover focus:border-ring"
      />
    </Dialog>
  );
}
