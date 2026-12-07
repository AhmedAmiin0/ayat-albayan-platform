import { createFormHook } from '@tanstack/react-form';
import { FormFrame } from '@ab/web-kit/components/form/FormFrame';
import { FormSubmit } from '@ab/web-kit/components/form/FormSubmit';
import { TextField } from '@ab/web-kit/components/form/TextField';
import { fieldContext, formContext } from './form-context';

export const { useAppForm } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: { TextField },
  formComponents: { FormFrame, FormSubmit },
});
