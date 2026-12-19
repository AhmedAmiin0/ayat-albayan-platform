import { View } from 'react-native';
import type { TreeBase } from '@/core/nav/tree-base';
import { LiveDot } from '@/inbox/thread/live';
import { HeldBell } from '@/notifications/HeldBell';
import { CompactToggle } from '@/inbox/threads-list/density';

interface InboxHeaderActionsProps {
  base: TreeBase;
  /** The live dot and the held bell are the admin's; the density switch is everyone's. */
  admin: boolean;
}

/** docs/44 K2; a teacher never joins the realtime channel, so teacher chats get neither. */
export function InboxHeaderActions({ base, admin }: InboxHeaderActionsProps) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <CompactToggle />
      {admin ? <LiveDot /> : null}
      {admin && base === '/sales' ? <HeldBell tree="sales" /> : null}
    </View>
  );
}
