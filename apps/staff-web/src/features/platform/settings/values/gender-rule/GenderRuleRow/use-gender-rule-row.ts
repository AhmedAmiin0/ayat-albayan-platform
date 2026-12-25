import { genderRuleQuery } from '@ab/client-core';
import type { GenderRuleView } from '@ab/settings';
import { useQuery } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { call, t } from '@ab/web-kit';
import type { GenderRuleRowProps } from './GenderRuleRow.types';

const words = t.genderRule;

/** The muted line under the name follows the saved answer. */
const hintOf = ({ on }: GenderRuleView): string => (on ? words.hint : words.looserBooking);

export function useGenderRuleRow({ phone, onSaved }: GenderRuleRowProps) {
  const rule = useQuery(genderRuleQuery(call));
  const [isOpen, setIsOpen] = useState(false);
  const labelId = useId();
  const view = rule.data;
  const saved = (now: GenderRuleView) => {
    setIsOpen(false);
    onSaved(now);
  };
  return {
    labelId,
    view,
    hint: view && !phone ? hintOf(view) : undefined,
    isBusy: rule.isPending,
    isFailed: rule.isLoadingError,
    retry: () => void rule.refetch(),
    isOpen,
    open: () => setIsOpen(true),
    close: () => setIsOpen(false),
    saved,
  };
}
