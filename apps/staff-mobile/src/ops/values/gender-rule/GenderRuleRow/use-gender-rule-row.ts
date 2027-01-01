import { genderRuleQuery, ruleAnswer } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { call, t } from '@ab/mobile-kit';
import type { GenderRuleRowProps } from './GenderRuleRow.types';

export function useGenderRuleRow({ saved }: GenderRuleRowProps) {
  const { data } = useQuery(genderRuleQuery(call));
  return {
    answer: ruleAnswer(data?.on ?? saved, t.genderRule),
    mayChange: data?.may_change === true,
  };
}
