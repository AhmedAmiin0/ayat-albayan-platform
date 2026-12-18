import { Icon, IconButton, cn, t } from '@ab/web-kit';
import type { SelectMarkProps } from './SelectMark.types';
import { useSelectMark } from './use-select-mark';

/** Beside each bubble while selecting: a 44 px round toggle in place of the bubble's tools. */
export function SelectMark(props: SelectMarkProps) {
  const mark = useSelectMark(props);
  return (
    <IconButton
      label={t.inbox.multi.pick}
      aria-pressed={mark.picked}
      onClick={mark.toggle}
      className={cn(
        'shrink-0 self-center rounded-full',
        mark.picked && 'bg-primary text-primary-foreground hover:bg-primary-hover',
      )}
    >
      <Icon name={mark.picked ? 'check' : 'plus'} />
    </IconButton>
  );
}
