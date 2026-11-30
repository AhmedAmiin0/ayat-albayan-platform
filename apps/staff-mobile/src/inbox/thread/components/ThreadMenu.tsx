import { t, Button, Sheet } from '@ab/mobile-kit';
import { useAfterClose } from './use-after-close';

export interface ThreadMenuItem {
  label: string;
  onPress: () => void;
}

interface ThreadMenuProps {
  open: boolean;
  /** In order; each closes the menu, then runs. */
  items: readonly ThreadMenuItem[];
  label?: string;
  onClose: () => void;
}

/** One overflow button leaves the name the width on a 360dp Android; no item outranks another. */
export function ThreadMenu({ open, items, label = t.inbox.chatMenu, onClose }: ThreadMenuProps) {
  const afterClose = useAfterClose();
  const run = (item: ThreadMenuItem) => {
    onClose();
    afterClose(item.onPress);
  };
  return (
    <Sheet open={open} label={label} testID="thread-menu" onClose={onClose}>
      {items.map((item) => (
        <Button key={item.label} variant="secondary" label={item.label} onPress={() => run(item)} />
      ))}
      <Button variant="secondary" label={t.common.cancel} onPress={onClose} />
    </Sheet>
  );
}
