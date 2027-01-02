import { useState } from 'react';
import { emptyLinkForm, type LinkForm } from './link-form';

interface NewLinkForm {
  form: LinkForm;
  patch: (next: Partial<LinkForm>) => void;
}

/** Keeps only what the person changed: rules that arrive late move the rest, never a choice. */
export function useNewLinkForm(defaultDays: number): NewLinkForm {
  const [changed, setChanged] = useState<Partial<LinkForm>>({});
  const form: LinkForm = { ...emptyLinkForm(defaultDays), ...changed };
  const patch = (next: Partial<LinkForm>): void => setChanged((prev) => ({ ...prev, ...next }));
  return { form, patch };
}
