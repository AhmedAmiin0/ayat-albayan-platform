import { createFormHook } from '@tanstack/react-form';
import { fieldContext, formContext } from './form-context';
import { FormFrame } from './FormFrame';
import { TextField } from './TextField';

export const { useAppForm } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: { TextField },
  formComponents: { FormFrame },
});
