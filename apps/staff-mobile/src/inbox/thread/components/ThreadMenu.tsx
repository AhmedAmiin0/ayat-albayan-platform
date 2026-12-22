import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { View } from 'react-native';
import { t, space, type, useTheme, AppText, Button, Sheet } from '@ab/mobile-kit';

/** iOS presents one modal at a time, so what an item opens waits for this one to close. */
const AFTER_MENU_MS = Platform.OS === 'ios' ? 350 : 0;

export interface ThreadMenuProps {
  open: boolean;
  /** In order; each closes the menu, then runs. A disabled one says why in its note. */
  items: readonly { label: string; onPress: () => void; disabled?: boolean; note?: string }[];
  label?: string;
  onClose: () => void;
}

/** One overflow button leaves the name the width on a 360dp Android; no item outranks another. */
export function ThreadMenu({ open, items, label = t.inbox.chatMenu, onClose }: ThreadMenuProps) {
  const { color } = useTheme();
  // A chat left within the wait never runs its pending action (a push from a closed chat).
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (pending.current) clearTimeout(pending.current);
  }, []);
  const run = (item: ThreadMenuProps['items'][number]) => {
    onClose();
    pending.current = setTimeout(item.onPress, AFTER_MENU_MS);
  };
  return (
    <Sheet open={open} label={label} testID="thread-menu" onClose={onClose}>
      {items.map((item) => (
        <View key={item.label} style={{ gap: space[1] }}>
          <Button
            variant="secondary"
            label={item.label}
            disabled={item.disabled}
            onPress={() => run(item)}
          />
          {item.note === undefined ? null : (
            <AppText style={{ fontSize: type.size.xs, color: color.ink2 }}>{item.note}</AppText>
          )}
        </View>
      ))}
      <Button variant="secondary" label={t.common.cancel} onPress={onClose} />
    </Sheet>
  );
}
