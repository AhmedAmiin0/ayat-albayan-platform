import { mappedRouteForm } from '@ab/client-core';
import { metaAppsRoutes } from '@ab/shared';
import { t, useAppForm } from '@ab/mobile-kit';
import { useCreateMetaApp, useUpdateMetaApp } from '@/ops/meta-apps/use-meta-apps';
import { formValues, toBody } from './meta-app-values';
import type { MetaAppFormProps } from './MetaAppForm.types';

/** Checked by the route's own body schema: create for a new app, the whole set for an edit. */
export function useMetaAppForm({ app, onClose, onCreated }: MetaAppFormProps) {
  const create = useCreateMetaApp();
  const update = useUpdateMetaApp(app?.id ?? '');
  const defaultValues = formValues(app);
  const config = app
    ? mappedRouteForm({
        route: metaAppsRoutes.update,
        defaultValues,
        toBody,
        send: async (body) => {
          await update.mutateAsync(body);
          onClose();
        },
      })
    : mappedRouteForm({
        route: metaAppsRoutes.create,
        defaultValues,
        toBody,
        send: async (body) => onCreated(await create.mutateAsync(body)),
      });
  const form = useAppForm(config);
  const ids = {
    messages: t.metaApps.errors,
    ltr: true,
    autoCapitalize: 'none',
    autoCorrect: false,
  } as const;
  return { form, app, ids };
}
