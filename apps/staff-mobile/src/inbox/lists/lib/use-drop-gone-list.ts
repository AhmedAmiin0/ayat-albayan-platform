import { useEffect } from 'react';

/** A vanished active list falls back to all chats once it is known to be gone. */
export function useDropGoneList(gone: boolean, onChange: (choice: 'all') => void): void {
  useEffect(() => {
    if (gone) onChange('all');
  }, [gone, onChange]);
}
