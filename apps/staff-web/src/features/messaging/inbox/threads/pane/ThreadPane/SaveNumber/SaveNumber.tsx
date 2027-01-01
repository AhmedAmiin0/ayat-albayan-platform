import { Button, Icon } from '@ab/web-kit';
import type { SaveNumberProps } from './SaveNumber.types';
import { useSaveNumber } from './use-save-number';

/**
 * Makes the number of a chat the academy started a new lead (R-LEAD-01). It stands in the header's
 * chip line, beside «not registered»: a line of its own took the messages' last room on a laptop.
 * That line scrolls and would clip a focus ring outside the button, so the ring sits inside it.
 */
export function SaveNumber(props: SaveNumberProps) {
  const v = useSaveNumber(props);
  if (!v.shown) return null;
  return (
    <Button
      type="button"
      size="sm"
      variant="secondary"
      className="shrink-0 -outline-offset-2"
      disabled={v.saving}
      onClick={v.save}
    >
      <Icon name="person" />
      {v.label}
    </Button>
  );
}
