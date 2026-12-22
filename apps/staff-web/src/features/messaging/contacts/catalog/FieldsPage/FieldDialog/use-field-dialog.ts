import { mappedRouteForm } from '@ab/client-core';
import { CRM_FIELD_KINDS, crmContactsCatalogRoutes, crmFieldKindSchema } from '@ab/shared';
import { useId } from 'react';
import { t, useAppForm } from '@ab/web-kit';
import { catalogWrites, useCrmWrite } from '@/features/messaging/contacts/api';
import type { FieldDialogProps } from './FieldDialog.types';
import {
  fieldPatch,
  isChoiceKind,
  MESSAGES,
  startOf,
  TEXT_FIELDS,
  typedChoices,
} from './field-dialog.helpers';

const W = t.crm.contacts.web.fields;

/**
 * Name, kind and the choices of a choice field, checked with the create route's schema. A saved
 * choice is never sent away: only new ones are typed, and they join the saved ones.
 */
export function useFieldDialog({ field, onClose }: FieldDialogProps) {
  const add = useCrmWrite(catalogWrites.addField);
  const edit = useCrmWrite(catalogWrites.editField);
  const saved = field?.choices ?? [];
  const form = useAppForm(
    mappedRouteForm({
      route: crmContactsCatalogRoutes.addField,
      defaultValues: startOf(field),
      toBody: (v) => {
        const kind = crmFieldKindSchema.safeParse(v.kind);
        const choices = typedChoices(v, saved);
        return kind.success ? { name: v.name, kind: kind.data, choices } : null;
      },
      send: async (body) => {
        await (field
          ? edit.mutateAsync({ id: field.id, patch: fieldPatch(body) })
          : add.mutateAsync(body));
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
    saved,
    savedLabel: W.savedChoices,
    isChoiceKind,
    choicesField: saved.length > 0 ? TEXT_FIELDS.newChoices : TEXT_FIELDS.choices,
  };
}
