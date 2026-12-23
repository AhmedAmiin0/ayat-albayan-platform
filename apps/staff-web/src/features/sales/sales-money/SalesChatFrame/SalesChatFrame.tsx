import type { ChatListRef, ThreadView } from '@ab/shared';
import type { ReactNode } from 'react';
import {
  CopyPhoneButton,
  showsPhone,
  useInboxMode,
  useThreadListsAction,
} from '@/features/messaging/inbox';
import { SalesChatButtons } from '@/features/sales/sales-money/SalesChatActions';
import { useSalesFamilyActions } from '@/features/sales/sales-money/use-sales-family-actions';

export interface SalesChatFrameProps {
  thread: ThreadView;
  /** The chat's lists, shown in the more menu for admin and sales (docs/22 §4). */
  lists?: readonly ChatListRef[] | undefined;
  /** Below 900px: the visible action as an icon button. */
  compact: boolean;
  /** The pane at this width, given the header's actions (null outside sales mode). */
  children: (actions: ReactNode) => ReactNode;
}

/** Dialogs stay at one tree position so crossing 900px with one open keeps it (docs/20 m13). */
export function SalesChatFrame({ thread, lists, compact, children }: SalesChatFrameProps) {
  const { primary, items, dialogs } = useSalesFamilyActions({ thread, compact });
  const listsAction = useThreadListsAction(thread.phone_e164, lists);
  const mode = useInboxMode();
  // Below 640px the header's «copy number» lives here, so the name keeps its room.
  const copy = compact && showsPhone(mode) ? [
    <CopyPhoneButton key="copy-phone" phone={thread.phone_e164} variant="item" className="sm:hidden" />,
  ] : [];
  const all = [...items, ...(listsAction.item ? [listsAction.item] : []), ...copy];
  return (
    <>
      {children(<SalesChatButtons primary={primary} items={all} />)}
      {dialogs}
      {listsAction.dialog}
    </>
  );
}
