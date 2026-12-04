import type { TeacherEarningView } from '@ab/money';
import type { SessionFilter } from '@ab/client-core';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import type { Tab } from '@/earnings/components/EarningsHeader';
import { useEarningsBalance } from '@/earnings/hooks/queries';
import { canPay, earningsTitle, payLabel, toggled } from './earnings-screen.helpers';

export function useTeacherEarningsScreen() {
  const { id = '' } = useLocalSearchParams<{ id?: string }>();
  const scope = { teacherId: id };
  const balance = useEarningsBalance(scope);
  const [tab, setTab] = useState<Tab>('sessions');
  const [filter, setFilter] = useState<SessionFilter>('all');
  const [selected, setSelected] = useState<Map<string, TeacherEarningView>>(new Map());
  const [paying, setPaying] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  return {
    id, scope, balance, tab, setTab, filter, setFilter, selected, paying, done,
    toggle: (row: TeacherEarningView) => setSelected((m) => toggled(m, row)),
    goBack: () => (paying ? setPaying(false) : router.back()),
    title: earningsTitle(balance.data?.teacher),
    payLabel: payLabel(selected.size),
    payable: canPay(balance.data?.outstanding),
    failed: balance.isError && !balance.data,
    startPay: () => {
      setDone(null);
      setPaying(true);
    },
    onPaid: (replayed: boolean) => {
      setPaying(false);
      setSelected(new Map());
      setDone(replayed ? t.earnings.replayed : t.earnings.saved);
    },
  };
}
