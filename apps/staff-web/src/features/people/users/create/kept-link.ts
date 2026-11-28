import type { CreateForm } from './create-form';

/** A linked record stays only while the role still links that kind of record. */
export const keptLink = (form: CreateForm, role: CreateForm['role']): CreateForm['linked'] =>
  form.linked?.kind === role ? form.linked : null;
