import {
  currentServerNow,
  type LinkFieldErrors,
  linkServerErrors,
  splitLinkCheck,
  toCreateBody,
  useNewLinkForm,
} from '@ab/client-core';
import { useState } from 'react';
import { useViewerTz } from '@/core/lib/clock';
import { useCreateLink, useLinkDays } from '@/short-links/api/link-hooks';

/** Checks with the API's schema before posting; a refusal lands on its field. */
export function useLinkForm(onCreated: (code: string) => void) {
  const { form, patch } = useNewLinkForm(useLinkDays().defaultDays);
  const [errors, setErrors] = useState<LinkFieldErrors>({});
  const tz = useViewerTz();
  const create = useCreateLink();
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
  return { form, set: patch, errors, submit, busy: create.isPending };
}

export type LinkFormState = ReturnType<typeof useLinkForm>;
