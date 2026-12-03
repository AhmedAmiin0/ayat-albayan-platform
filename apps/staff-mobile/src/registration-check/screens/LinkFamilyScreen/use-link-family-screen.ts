import type { RegistrationCheckQuery, RegistrationMatch } from '@ab/shared';
import { formatPhone } from '@ab/core';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { usePermissions, t, ltr } from '@ab/mobile-kit';
import { backWithin } from '@/core/nav/back-within';
import { inTree, useTreeBase } from '@/core/nav/tree-base';
import { linkFamilyErrorText, useLinkFamily } from '@/registration-check/lib/link-family';
import { searchOf, useRegistrationCheck } from '@/registration-check/lib/registration-check';

/** The chat's number and its lead (ThreadView.lead_id), from the chat's «⋮» menu. */
type Params = Partial<Record<'phone' | 'leadId', string>>;

/** The confirm question with the family's name and code, the code kept left-to-right. */
const confirmText = (m: RegistrationMatch) =>
  t.inbox.linkFamily.confirm.replace('{name}', m.name).replace('{code}', ltr(m.code));

type Link = ReturnType<typeof useLinkFamily>;
type OnPick = (m: RegistrationMatch | null) => void;

const subtitleOf = (phone: string) => (phone ? ltr(formatPhone(phone)) : undefined);

/** The answer, then the confirm of a picked family, else the search. */
function viewOf(link: Link, picked: RegistrationMatch | null) {
  const done = link.data ?? null;
  return { done, picked: done ? null : picked, searching: !done && !picked };
}

function confirmOf(link: Link, picked: RegistrationMatch | null, pick: OnPick) {
  return {
    confirm: {
      message: picked ? confirmText(picked) : '',
      confirmLabel: link.isPending ? t.inbox.linkFamily.linking : t.inbox.linkFamily.submit,
      busy: link.isPending,
      onConfirm: () => picked && link.mutate(picked.code),
      onCancel: () => !link.isPending && pick(null),
    },
    error: link.isError ? linkFamilyErrorText(link.error) : null,
  };
}

export function useLinkFamilyScreen() {
  const { phone = '', leadId = '' } = useLocalSearchParams<Params>();
  const can = usePermissions();
  const base = useTreeBase();
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState<RegistrationCheckQuery | null>(null);
  const [picked, setPicked] = useState<RegistrationMatch | null>(null);
  const check = useRegistrationCheck(search);
  const link = useLinkFamily(leadId);
  const pick: OnPick = (m) => {
    link.reset();
    setPicked(m);
  };
  return {
    subtitle: subtitleOf(phone),
    allowed: [can('leads.link_family'), can('students.check_registration'), leadId !== ''].every(
      Boolean,
    ),
    back: () => backWithin(inTree(base, '/inbox')),
    ...viewOf(link, picked),
    ...confirmOf(link, picked, pick),
    search: { query, search, check, onPick: pick },
    find: (q: string) => {
      setQuery(q);
      setSearch(searchOf('name', q).search ?? null);
    },
  };
}
