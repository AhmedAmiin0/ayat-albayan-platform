import type { PipelineCard } from '@ab/shared';
import { useRef } from 'react';
import type { View } from 'react-native';
import type { AppTextNode, SheetProps } from '@ab/mobile-kit';
import { nextCard } from './pipeline-list.helpers';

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
    aimAt: (card: PipelineCard) => {
      returnFocus.current = cards.current.get(card.lead_id) ?? titleRef.current;
    },
    aimAfter: (items: readonly PipelineCard[], card: PipelineCard) => {
      const next = nextCard(items, card.lead_id);
      returnFocus.current =
        (next === null ? undefined : cards.current.get(next)) ?? titleRef.current;
    },
  };
}
