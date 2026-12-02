import type { ReactNode } from 'react';

export interface ThreadsListProps {
  /** Under the header: the admin's chats/leads switch. */
  switcher?: ReactNode;
  /** The header's start: a back where the list is opened from a row (the teacher's More). */
  leading?: ReactNode;
}
