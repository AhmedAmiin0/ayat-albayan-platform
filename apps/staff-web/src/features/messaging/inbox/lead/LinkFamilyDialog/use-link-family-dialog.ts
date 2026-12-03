import type { RegistrationMatch } from '@ab/shared';
import { formatPhone } from '@ab/core';
import { useQuery } from '@tanstack/react-query';
import { useId, useState, type SubmitEvent } from 'react';
import { t } from '@ab/web-kit';
import { checkRequest, registrationCheckQuery, type RegistrationAsk } from '@/features/sales/sales';
import { linkFamilyErrorText, searchErrorText } from '@/features/messaging/inbox/lead/link-family';
import type { LinkFamilyDialogProps } from './LinkFamilyDialog.types';
import { useLinkMutation } from './use-link-mutation';

export function useLinkFamilyDialog(props: LinkFamilyDialogProps) {
  const formId = useId();
  const [query, setQuery] = useState('');
  const [invalid, setInvalid] = useState<string | undefined>(undefined);
  const [asked, setAsked] = useState<RegistrationAsk | null>(null);
  const [picked, setPicked] = useState<RegistrationMatch | null>(null);
  const answer = useQuery(registrationCheckQuery(asked));
  const link = useLinkMutation(props.onDone);
  // With no pick an edited name is searched again before anything is linked.
  const pick = (m: RegistrationMatch | null) => {
    setPicked(m);
    link.reset();
  };
  return {
    formId,
    query,
    invalid,
    picked,
    pick,
    phone: formatPhone(props.phone),
    linking: link.isPending,
    searching: answer.isFetching,
    linkError: link.isError ? linkFamilyErrorText(link.error) : null,
    searchError: asked && answer.isError ? searchErrorText(answer.error) : null,
    view: asked ? answer.data : undefined,
    onLink: (code: string) => link.mutate({ leadId: props.leadId, code }),
    onQuery: (value: string) => {
      setQuery(value);
      pick(null);
    },
    search: (e: SubmitEvent) => {
      e.preventDefault();
      const r = checkRequest('name', query);
      setInvalid(r.ok ? undefined : t.registrationCheck.error[r.code]);
      setAsked(r.ok ? r.query : null);
      pick(null);
    },
  };
}
