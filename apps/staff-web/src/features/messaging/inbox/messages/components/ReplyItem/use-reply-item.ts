import { useId } from 'react';

/** The id that ties the disabled reply to the reason shown under it. */
export function useReplyItem(): { reasonId: string } {
  return { reasonId: useId() };
}
