import { crmDealContactsQuery } from '@ab/client-core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { dealCalls, dealCreate } from '@/inbox/leads/pipeline/deal-api';
import { dealSaveError } from '@/inbox/leads/pipeline/DealList/deal-list.helpers';
import { contactItems, formErrors, hasErrors, openingStage } from './deal-form.helpers';
import type { DealFormErrors, DealFormProps } from './DealForm.types';

/** The create, with the deal reads it makes stale once it settles. */
function useCreate() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: dealCreate.mutationFn,
    onSettled: (_r, _e, body) =>
      Promise.all(
        dealCreate.staleKeys(body).map((queryKey) => client.invalidateQueries({ queryKey })),
      ),
  });
}

/** The contact search, the picks and the save; the checks show once a save was tried. */
export function useDealForm(p: DealFormProps) {
  const [q, setQ] = useState('');
  const [contact, setContact] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [stage, setStage] = useState(openingStage(p));
  const [errors, setErrors] = useState<DealFormErrors | null>(null);
  const found = useQuery(crmDealContactsQuery(dealCalls, q));
  const create = useCreate();
  const items = found.data?.items;
  const send = (contactId: string) => {
    const body = { pipeline_id: p.pipeline, stage_id: stage, contact_id: contactId };
    const named = { ...body, title: title.trim() };
    // mutateAsync settles after the sheet closed too, so a late answer is still said.
    void create.mutateAsync(named).then(() => p.onSaved(named.title), p.onFailed);
  };
  return {
    contacts: contactItems(items ?? []),
    noContact: items?.length === 0,
    contact: contact ?? '',
    title,
    stage,
    stages: p.stages.map((s) => ({ value: s.id, label: s.name })),
    errors,
    busy: create.isPending,
    failure: create.isError ? dealSaveError(create.error) : null,
    search: setQ,
    pickContact: setContact,
    changeTitle: setTitle,
    pickStage: setStage,
    save: () => {
      const checked = formErrors(contact, title);
      setErrors(checked);
      if (!hasErrors(checked)) send(contact ?? '');
    },
  };
}
