import { mappedRouteForm } from '@ab/client-core';
import { metaAppsRoutes, type MetaAppCreate } from '@ab/shared';
import { useId } from 'react';
import { t, useAppForm } from '@ab/web-kit';
import { createMetaApp, updateMetaApp } from '@/features/messaging/numbers/meta-apps/meta-apps-api';
import { useNumbersMutation } from '@/features/messaging/numbers/use-numbers-mutation';
import { metaAppBody, metaAppValues } from './meta-app-form.helpers';
import type { MetaAppFormDialogProps } from './MetaAppFormDialog.types';

const messages = () => ({ ...t.metaApps.errors, error: t.metaApps.errors.generic });

/** An edit sends every field too, so add and edit both check with the create schema. */
export function useMetaAppFormDialog({ view, onClose }: MetaAppFormDialogProps) {
  const save = useNumbersMutation(
    (body: MetaAppCreate) => (view ? updateMetaApp({ id: view.id, body }) : createMetaApp(body)),
    { onDone: onClose },
  );
  const form = useAppForm(
    mappedRouteForm({
      route: metaAppsRoutes.create,
      defaultValues: metaAppValues(view),
      toBody: metaAppBody,
      send: (body) => save.mutateAsync(body),
    }),
  );
  return {
    form,
    formId: useId(),
    messages: messages(),
    title: view ? t.metaApps.form.editTitle : t.metaApps.form.addTitle,
  };
}
