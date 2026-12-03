import { router } from 'expo-router';
import { useState } from 'react';
import type { SubscribePillProps } from './SubscribePill.types';

/** One child goes straight to its page; several open the pick first. */
export function useSubscribePill({ action }: SubscribePillProps) {
  const [picking, setPicking] = useState(false);
  const { href, targets } = action;
  return {
    picking,
    press: () => (href ? router.push(href) : setPicking(true)),
    close: () => setPicking(false),
    items: targets?.map((target) => ({
      label: target.label,
      onPress: () => router.push(target.href),
    })),
  };
}
