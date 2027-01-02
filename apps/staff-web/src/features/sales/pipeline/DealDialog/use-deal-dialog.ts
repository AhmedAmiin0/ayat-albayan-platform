import { mappedRouteForm } from '@ab/client-core';
import { crmDealRoutes } from '@ab/shared';
import { useId } from 'react';
import { t, useAppForm } from '@ab/web-kit';
import { useCrmWrite } from '@/features/messaging/contacts';
import { dealCreate } from '@/features/sales/pipeline/api';
import type { DealDialogProps, DealFormValues } from './DealDialog.types';
import { DEAL_MESSAGES, dealSaveText, missingOf, savedOrWorded } from './deal-dialog.helpers';

const D = t.crm.pipeline.deals;

/** A contact the viewer may see, a title and a stage; the body's own schema checks them. */
export function useDealDialog(props: DealDialogProps) {
  const { pipelineId, stages, stage, onSaved, onFailed, onClose } = props;
  const create = useCrmWrite(dealCreate);
  const defaultValues: DealFormValues = {
    contact_id: '',
    title: '',
    stage_id: stage ?? stages[0]?.id ?? '',
  };
  const form = useAppForm(
    mappedRouteForm({
      route: crmDealRoutes.create,
      defaultValues,
      check: missingOf,
      toBody: (v: DealFormValues) => ({ pipeline_id: pipelineId, ...v }),
      send: async (body) => {
        await create.mutateAsync(body).catch((e: unknown) => {
          onFailed(dealSaveText(e));
          return savedOrWorded(e);
        });
        onSaved(body.title);
      },
    }),
  );
  return {
    form,
    stages: stages.map((s) => ({ value: s.id, label: s.name })),
    dialog: {
      title: D.new,
      Submit: form.FormSubmit,
      Frame: form.FormFrame,
      formId: useId(),
      submitLabel: D.save,
      messages: DEAL_MESSAGES,
      onClose,
    },
  };
}
