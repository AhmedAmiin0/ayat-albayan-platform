import { mappedRouteForm } from '@ab/client-core';
import { CRM_FIELD_KINDS, crmContactsCatalogRoutes, crmFieldKindSchema } from '@ab/shared';
import { useId } from 'react';
import { t, useAppForm } from '@ab/web-kit';
import { catalogWrites, useCrmWrite } from '@/features/messaging/contacts/api';
import type { FieldDialogProps, FieldValues } from './FieldDialog.types';
import { MESSAGES } from './field-dialog.helpers';

const W = t.crm.contacts.web.fields;
const SPLIT = /[,،\n]/;

const choicesOf = (text: string) =>
  text
    .split(SPLIT)
    .map((c) => c.trim())
    .filter((c) => c !== '');

const EMPTY: FieldValues = { name: '', kind: 'text', choices: '' };

const startOf = (field: FieldDialogProps['field']): FieldValues =>
  field === null
    ? EMPTY
    : { name: field.name, kind: field.kind, choices: field.choices.join(t.common.listSeparator) };

/** Name, kind and the choices of a choice field, checked with the create route's schema. */
export function useFieldDialog({ field, onClose }: FieldDialogProps) {
  const add = useCrmWrite(catalogWrites.addField);
  const edit = useCrmWrite(catalogWrites.editField);
  const form = useAppForm(
    mappedRouteForm({
      route: crmContactsCatalogRoutes.addField,
      defaultValues: startOf(field),
      toBody: (v) => {
        const kind = crmFieldKindSchema.safeParse(v.kind);
        return kind.success
          ? { name: v.name, kind: kind.data, choices: choicesOf(v.choices) }
          : null;
      },
      send: async (body) => {
        const patch = { name: body.name, choices: body.choices };
        await (field ? edit.mutateAsync({ id: field.id, patch }) : add.mutateAsync(body));
        onClose();
      },
    }),
  );
  return {
    form,
    dialog: {
      layout: 'sheet' as const,
      title: field ? W.editTitle : W.add,
      Submit: form.FormSubmit,
      Frame: form.FormFrame,
      formId: useId(),
      submitLabel: t.common.save,
      messages: MESSAGES,
      onClose,
    },
    kinds: CRM_FIELD_KINDS.map((kind) => ({
      value: kind,
      label: t.crm.contacts.common.fieldKind[kind],
    })),
    fixedKind: field !== null,
  };
}
