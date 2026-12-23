import { useQuery } from '@tanstack/react-query';
import type { MouseEvent } from 'react';
import { canDo, iconButtonClass, meQuery } from '@ab/web-kit';
import type { ChatLinkProps, ChatLinkView } from './ChatLink.types';

const LOOK = {
  icon: { className: iconButtonClass, icon: true },
  text: { className: 'text-lapis underline underline-offset-4', icon: false },
} as const;

/** A row's own click opens its profile; the link must not trigger it too. */
const own = (e: MouseEvent) => e.stopPropagation();

/** inbox.read, and never a teacher (no family's number reaches her). */
function useMayChat(): boolean {
  const me = useQuery(meQuery).data;
  return canDo(me, 'inbox.read') && me?.role !== 'teacher';
}

const shownPhone = (may: boolean, phone: string | null | undefined): string | null =>
  may && phone ? phone : null;

/** Hidden without a number, without inbox.read, and for a teacher. */
export function useChatLink(props: ChatLinkProps): ChatLinkView {
  const may = useMayChat();
  return {
    phone: shownPhone(may, props.phone),
    to: props.sales ? '/sales/inbox' : '/admin/inbox',
    ...LOOK[props.variant ?? 'icon'],
    onClick: own,
  };
}
