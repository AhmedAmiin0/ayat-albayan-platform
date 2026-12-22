import type { MouseEvent } from 'react';

export interface ChatLinkProps {
  /** The person's number (E.164): the chat it opens; none means no link. */
  phone: string | null | undefined;
  /** The accessible name, saying whose chat it is. */
  label: string;
  /** An icon button in a row, or the words "open the chat" beside a value. */
  variant?: 'icon' | 'text';
  /** The visible words of the text variant; the default says "open the chat". */
  text?: string;
  /** The salesperson's inbox instead of the admin's. */
  sales?: boolean;
}

export interface ChatLinkView {
  /** The number to open; null: no link. */
  phone: string | null;
  to: '/admin/inbox' | '/sales/inbox';
  className: string;
  icon: boolean;
  onClick: (e: MouseEvent) => void;
}
