import { mappedRouteForm } from '@ab/client-core';
import { crmPipelinesRoutes } from '@ab/shared';
import { useId } from 'react';
import { t, useAppForm } from '@ab/web-kit';
import { useCrmWrite } from '@/features/messaging/contacts';
import type { NameEdit } from '@/features/sales/pipeline/StagesPage/StagesPage.types';
import { createWrite, orderWrite } from '@/features/sales/pipeline/StagesPage/stages-page.helpers';
import type { NameDialogProps } from './NameDialog.types';

const S = t.crm.pipeline.stagesPage;
const MESSAGES = { noAnswer: S.failed, error: S.failed };

const WORDS: Readonly<
  Record<NameEdit['mode'], (edit: NameEdit) => { title: string; label: string }>
> = {
  newPipeline: () => ({ title: S.newPipeline, label: S.pipelineName }),
  newStage: () => ({ title: S.newStage, label: S.stageName }),
  rename: (edit) => ({
    title: S.rename,
    label: edit.mode === 'rename' && edit.target.kind === 'pipeline' ? S.pipelineName : S.stageName,
  }),
};

/** One name (1 to 60 characters once trimmed): a new pipeline, a new stage or a rename. */
export function useNameDialog({ edit, onClose }: NameDialogProps) {
  const create = useCrmWrite(createWrite);
  const rename = useCrmWrite(orderWrite);
  const save = (name: string) =>
    edit.mode === 'rename'
      ? rename.mutateAsync({ target: edit.target, body: { name } })
      : create.mutateAsync({ pipelineId: edit.mode === 'newStage' ? edit.pipelineId : null, name });
  const form = useAppForm(
    mappedRouteForm({
      route: crmPipelinesRoutes.create,
      defaultValues: { name: edit.mode === 'rename' ? edit.target.name : '' },
      toBody: (v: { name: string }) => v,
      send: async (body) => {
        await save(body.name);
        onClose();
      },
    }),
  );
  const words = WORDS[edit.mode](edit);
  return {
    form,
    label: words.label,
    messages: MESSAGES,
    dialog: {
      layout: 'sheet' as const,
      title: words.title,
      Submit: form.FormSubmit,
      Frame: form.FormFrame,
      formId: useId(),
      submitLabel: S.save,
      messages: MESSAGES,
      onClose,
    },
  };
}
