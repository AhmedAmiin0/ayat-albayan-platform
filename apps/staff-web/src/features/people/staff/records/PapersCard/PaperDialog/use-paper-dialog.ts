import { mappedRouteForm, UploadError } from '@ab/client-core';
import { staffPaperRoutes, staffPaperUploadSchema, type StaffPaperCreate } from '@ab/shared';
import { t, useAppForm } from '@ab/web-kit';
import { useSelector } from '@tanstack/react-form';
import { paperWritesOf, useHrWrite } from '@/features/people/staff/api';
import { olderPapers } from '@/features/people/staff/records/PapersCard/ReplacesField';
import {
  bodyOf,
  kindOptions,
  offeredKinds,
  PAPER_MESSAGES,
  paperIssues,
  shownValues,
  startOf,
} from './paper-dialog.helpers';
import type { PaperDialogProps, PaperValues } from './PaperDialog.types';

const P = t.hr.file.papers;

/** The file goes first and the paper is registered after it, so a broken upload leaves nothing. */
export function usePaperDialog({ person, list, kindId, onClose }: PaperDialogProps) {
  const add = useHrWrite(paperWritesOf(person.id).add);
  const kinds = offeredKinds(list, person);
  const contracts = person.contracts ?? [];
  const choices = { list, kinds, contracts };
  const shown = (v: PaperValues) => shownValues(choices, v);
  const form = useAppForm(
    mappedRouteForm({
      route: staffPaperRoutes.add,
      defaultValues: startOf(choices, kindId),
      check: (v: PaperValues) => paperIssues(shown(v)),
      toBody: (v) => bodyOf(shown(v)),
      send: async (body) => {
        await save(body);
        onClose();
      },
    }),
  );
  const values = shown(useSelector(form.store, (state) => state.values));
  async function save({ path: _, ...draft }: StaffPaperCreate) {
    const { file } = form.state.values;
    if (file === null) return;
    const sent = staffPaperUploadSchema.parse({ mime: file.type, size: file.size });
    await add.mutateAsync({ ...draft, ...sent, file: { body: file, contentType: sent.mime } });
  }
  const noAnswer = add.error instanceof UploadError ? P.form.uploadFailed : t.common.noAnswer;
  return {
    form,
    dialog: {
      title: P.add,
      submitLabel: P.form.submit,
      messages: { ...PAPER_MESSAGES, noAnswer },
    },
    kind: { label: P.form.kind, options: kindOptions(kinds) },
    contracts,
    values,
    older: olderPapers(list, values.kind_id),
    /** Another kind has other older papers, so what was chosen among them goes. */
    pickKind: (id: string) => {
      form.setFieldValue('kind_id', id);
      form.setFieldValue('replaces', null);
    },
  };
}
