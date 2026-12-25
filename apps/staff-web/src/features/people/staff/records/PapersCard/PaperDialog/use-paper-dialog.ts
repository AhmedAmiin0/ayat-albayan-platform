import { mappedRouteForm, UploadError } from '@ab/client-core';
import { staffPaperRoutes, staffPaperUploadSchema, type StaffPaperCreate } from '@ab/shared';
import { t, useAppForm } from '@ab/web-kit';
import { paperWritesOf, useHrWrite } from '@/features/people/staff/api';
import {
  olderPapers,
  suggestedOlder,
} from '@/features/people/staff/records/PapersCard/ReplacesField';
import {
  bodyOf,
  isOfContract,
  kindOptions,
  offeredKinds,
  PAPER_MESSAGES,
  paperIssues,
  startOf,
} from './paper-dialog.helpers';
import type { PaperDialogProps, PaperValues } from './PaperDialog.types';

const P = t.hr.file.papers;

/** The file goes first and the paper is registered after it, so a broken upload leaves nothing. */
export function usePaperDialog({ person, list, kindId, onClose }: PaperDialogProps) {
  const add = useHrWrite(paperWritesOf(person.id).add);
  const kinds = offeredKinds(list, person);
  const contracts = person.contracts ?? [];
  const ofContract = (v: PaperValues) => isOfContract(kinds, v.kind_id);
  const form = useAppForm(
    mappedRouteForm({
      route: staffPaperRoutes.add,
      defaultValues: startOf({ list, kinds, contracts, kindId }),
      check: (v: PaperValues) => paperIssues(v, ofContract(v)),
      toBody: (v) => bodyOf(v, ofContract(v)),
      send: async (body) => {
        await save(body);
        onClose();
      },
    }),
  );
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
    ofContract,
    olderOf: (v: PaperValues) => olderPapers(list, v.kind_id),
    /** Another kind has other older papers, so what was chosen among them goes. */
    pickKind: (id: string) => {
      form.setFieldValue('kind_id', id);
      form.setFieldValue('replaces', suggestedOlder(olderPapers(list, id)));
    },
  };
}
