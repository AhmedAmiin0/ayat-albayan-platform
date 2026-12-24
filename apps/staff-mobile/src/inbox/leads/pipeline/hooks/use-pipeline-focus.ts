import { useRef } from 'react';
import type { View } from 'react-native';
import type { AppTextNode, SheetProps } from '@ab/mobile-kit';
import { nextCard } from '@/inbox/leads/pipeline/PipelineList/pipeline-list.helpers';

type Focus = NonNullable<SheetProps['returnFocus']>['current'];

/**
 * Where the reader goes when the move sheet closes: back to the card it opened from, or after a
 * move to the next card of the old stage, else the view's heading (the kit's pills take no ref).
 */
export function usePipelineFocus() {
  const titleRef = useRef<AppTextNode>(null);
  const returnFocus = useRef<Focus>(null);
  const cards = useRef(new Map<string, View>());
  return {
    titleRef,
    returnFocus,
    cardRef: (id: string) => (node: View | null) => {
      if (node === null) cards.current.delete(id);
      else cards.current.set(id, node);
    },
    aimAt: (id: string) => {
      returnFocus.current = cards.current.get(id) ?? titleRef.current;
    },
    aimAfter: (ids: readonly string[], id: string) => {
      const next = nextCard(ids, id);
      returnFocus.current =
        (next === null ? undefined : cards.current.get(next)) ?? titleRef.current;
    },
  };
}
