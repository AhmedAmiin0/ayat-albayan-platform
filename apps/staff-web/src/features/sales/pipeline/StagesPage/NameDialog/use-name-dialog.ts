import { mappedRouteForm } from '@ab/client-core';
import { crmPipelinesRoutes } from '@ab/shared';
import { useId } from 'react';
import { t, useAppForm } from '@ab/web-kit';
import { useCrmWrite } from '@/features/messaging/contacts';
import type { NameEdit } from '@/features/sales/pipeline/StagesPage/StagesPage.types';
import {
  createWrite,
  orderErrorText,
  orderWrite,
} from '@/features/sales/pipeline/StagesPage/stages-page.helpers';
import type { NameDialogProps } from './NameDialog.types';

const S = t.crm.pipeline.stagesPage;
const MESSAGES = {
  noAnswer: S.failed,
  error: S.failed,
  pipeline_not_found: S.gone,
  stage_not_found: S.gone,
};
/** A live name already in use (409) shows under the name field; the dialog stays open. */
const FIELD_MESSAGES = { ...MESSAGES, name_taken: t.crm.pipeline.errors.name_taken };
const CODE_FIELDS = { name_taken: 'name' };

const WORDS: Readonly<
  Record<NameEdit['mode'], (edit: NameEdit) => { title: string; label: string }>
> = {
  newPipeline: () => ({ title: S.newPipeline, label: S.pipelineName }),
  newStage: () => ({ title: S.newStage, label: S.stageName }),
  rename: (edit) => ({
    title: S.rename,
    label: edit.mode === 'rename' && edit.target.route === 'update' ? S.pipelineName : S.stageName,
  }),
};

/** One name (1 to 60 characters once trimmed): a new pipeline, a new stage or a rename. */
export function useNameDialog({ edit, onSaved, onFailed, onClose }: NameDialogProps) {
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
      codeFields: CODE_FIELDS,
      send: async (body) => {
        await save(body.name).catch((e: unknown) => {
          onFailed(orderErrorText(e) ?? S.failed);
          throw e;
        });
        onSaved();
      },
    }),
  );
  const words = WORDS[edit.mode](edit);
  return {
    form,
    label: words.label,
    messages: FIELD_MESSAGES,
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
