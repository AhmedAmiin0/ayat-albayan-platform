import { formatPhone } from '@ab/core';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { usePermissions, t } from '@ab/mobile-kit';
import type { RegistrationCheckBy, RegistrationCheckQuery } from '@ab/shared';
import { backWithin } from '@/core/nav/back-within';
import { inTree, useTreeBase } from '@/core/nav/tree-base';
import { searchOf, useRegistrationCheck } from '@/registration-check/lib/registration-check';

/** The chat's number (from the thread header), checked at once. */
type Params = Partial<Record<'phone', string>>;

export function useRegistrationCheckScreen() {
  const params = useLocalSearchParams<Params>();
  const first = searchOf('phone', params.phone ?? '');
  const can = usePermissions();
  const base = useTreeBase();
  const [by, setBy] = useState<RegistrationCheckBy>(params.phone ? 'phone' : 'name');
  const [text, setText] = useState({
    phone: params.phone ? formatPhone(params.phone) : '',
    name: '',
  });
  const [search, setSearch] = useState<RegistrationCheckQuery | null>(first.search ?? null);
  const [invalid, setInvalid] = useState<string>();
  const check = useRegistrationCheck(search);
  const submit = () => {
    const next = searchOf(by, text[by]);
    if (next.error) {
      setInvalid(t.registrationCheck.error[next.error]);
      setSearch(null);
      return;
    }
    setInvalid(undefined);
    if (JSON.stringify(next.search) === JSON.stringify(search)) void check.refetch();
    else setSearch(next.search);
  };
  return {
    allowed: can('students.check_registration'),
    back: () => backWithin(inTree(base, '/inbox')),
    by,
    text: text[by],
    onText: (value: string) => setText((s) => ({ ...s, [by]: value })),
    pick: (mode: RegistrationCheckBy) => {
      setBy(mode);
      setInvalid(undefined);
      setSearch(null);
    },
    submit,
    check,
    invalid,
    shown: invalid ? null : search,
  };
}
