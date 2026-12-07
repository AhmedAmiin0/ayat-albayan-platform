import { Button, Dialog } from '@ab/web-kit';
import { JuzList } from './JuzList';
import type { JuzPickerProps } from './JuzPicker.types';
import { useJuzPicker } from './use-juz-picker';

/** Several whole juz of one track at once; a juz the track already has cannot be ticked. */
export function JuzPicker({ kind, content, onDone, onClose }: JuzPickerProps) {
  const { p, title, choices, picked, none, toggle, count, warning } = useJuzPicker({
    kind,
    content,
  });
  return (
    <Dialog
      title={title}
      onClose={onClose}
      layout="center"
      actions={
        <>
          <Button type="button" variant="ghost" onClick={onClose}>
            {p.cancel}
          </Button>
          <Button type="button" disabled={none} onClick={() => onDone(picked)}>
            {p.done}
          </Button>
        </>
      }
    >
      <div className="grid gap-3">
        <p className="text-xs text-ink-2">{p.juzHint}</p>
        <JuzList choices={choices} onToggle={toggle} />
        {!none && (
          <p role="status" className="text-sm text-ink-2">
            {count}
          </p>
        )}
        {warning && (
          <p role="status" className="text-sm text-ink-2">
            {warning}
          </p>
        )}
      </div>
    </Dialog>
  );
}
