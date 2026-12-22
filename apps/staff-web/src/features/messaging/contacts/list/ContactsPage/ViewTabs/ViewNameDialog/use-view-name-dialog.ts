import { routeForm } from '@ab/client-core';
import { crmContactsCatalogRoutes } from '@ab/shared';
import { useId } from 'react';
import { t, useAppForm } from '@ab/web-kit';
import type { ViewNameDialogProps } from './ViewNameDialog.types';
import { MESSAGES } from './view-name-dialog.helpers';

/** The name checked with the rename route's own schema; save and rename share it. */
export function useViewNameDialog({ title, initial, onSave, onClose }: ViewNameDialogProps) {
  const form = useAppForm(
    routeForm({
      route: crmContactsCatalogRoutes.renameView,
      defaultValues: { name: initial },
      send: (body) => onSave(body.name),
    }),
  );
  const dialog = {
    layout: 'sheet' as const,
    title,
    Submit: form.FormSubmit,
    Frame: form.FormFrame,
    formId: useId(),
    submitLabel: t.common.save,
    messages: MESSAGES,
    onClose,
  };
  return { form, dialog };
}
