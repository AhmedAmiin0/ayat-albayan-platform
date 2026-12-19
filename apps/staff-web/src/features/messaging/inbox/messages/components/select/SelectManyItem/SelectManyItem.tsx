import { Button, Icon, cn, t } from '@ab/web-kit';
import type { SelectManyItemProps } from './SelectManyItem.types';
import { useSelectManyItem } from './use-select-many-item';

/** The bubble menu's select-several item: starts selecting with this message picked. */
export function SelectManyItem(props: SelectManyItemProps) {
  const item = useSelectManyItem(props);
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={item.onClick}
      className={cn(props.className, 'justify-start border-0 font-normal')}
    >
      <Icon name="check" className="text-ink-3" />
      {t.crm.inbox.select.many}
    </Button>
  );
}
