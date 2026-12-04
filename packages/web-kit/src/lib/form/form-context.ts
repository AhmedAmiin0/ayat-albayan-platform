import { createFormHookContexts } from '@tanstack/react-form';

// Apart from app-form, which imports the field and form components that read these contexts.
export const { fieldContext, formContext, useFieldContext, useFormContext } =
  createFormHookContexts();
