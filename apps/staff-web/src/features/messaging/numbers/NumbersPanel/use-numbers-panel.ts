import { useState } from 'react';
import { usePermissions } from '@ab/web-kit';
import { numbersMatch } from '@/features/messaging/numbers/numbers-section';
import type { NumbersPanelProps } from './NumbersPanel.types';
import type { NumbersTab } from './numbers-tab.schemas';

/** The numbers tab opens first. */
export function useNumbersPanel({ query }: NumbersPanelProps) {
  const { can } = usePermissions();
  const [tab, setTab] = useState<NumbersTab>('numbers');
  return { visible: numbersMatch(query), manage: can('numbers.manage'), tab, onTab: setTab };
}
