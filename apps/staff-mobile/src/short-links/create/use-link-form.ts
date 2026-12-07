import {
  currentServerNow,
  emptyLinkForm,
  type LinkFieldErrors,
  type LinkForm,
  linkServerErrors,
  SHORT_LINK_DEFAULT_DAYS,
  splitLinkCheck,
  toCreateBody,
} from '@ab/client-core';
import { useState } from 'react';
import { useViewerTz } from '@/core/lib/clock';
import { useCreateLink } from '@/short-links/api/link-hooks';

/** Checks with the API's schema before posting; a refusal lands on its field. */
export function useLinkForm(onCreated: (code: string) => void) {
  const [form, setForm] = useState<LinkForm>(() => emptyLinkForm(SHORT_LINK_DEFAULT_DAYS));
  const [errors, setErrors] = useState<LinkFieldErrors>({});
  const tz = useViewerTz();
  const create = useCreateLink();
  const set = (patch: Partial<LinkForm>) => setForm((f) => ({ ...f, ...patch }));
  const submit = () => {
    const asked = toCreateBody(form, { now: currentServerNow(), tz });
    const { body, errors: wrong } = splitLinkCheck(asked);
    setErrors(wrong);
    if (body === null) return;
    create.mutate(body, {
      onSuccess: (link) => onCreated(link.code),
      onError: (e) => setErrors(linkServerErrors(e)),
    });
  };
  return { form, set, errors, submit, busy: create.isPending };
}

export type LinkFormState = ReturnType<typeof useLinkForm>;
