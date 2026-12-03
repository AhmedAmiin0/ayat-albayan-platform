import { Ltr, Field, Input, Dialog, t } from '@ab/web-kit';
import { LinkActions } from './LinkActions';
import type { LinkFamilyDialogProps } from './LinkFamilyDialog.types';
import { LinkResults } from './LinkResults';
import { useLinkFamilyDialog } from './use-link-family-dialog';

/** Linking adds this number as the family's second number; nothing is sent and the owner stays. */
export function LinkFamilyDialog(props: LinkFamilyDialogProps) {
  const d = useLinkFamilyDialog(props);
  return (
    <Dialog
      title={t.inbox.linkFamily.title}
      description={
        <>
          <Ltr className="block font-semibold text-ink-2">{d.phone}</Ltr>
          {t.inbox.linkFamily.hint}
        </>
      }
      onClose={props.onClose}
      actions={
        <LinkActions
          formId={d.formId}
          picked={d.picked}
          linking={d.linking}
          searching={d.searching}
          onLink={d.onLink}
          onClose={props.onClose}
        />
      }
    >
      <form id={d.formId} className="grid gap-4" onSubmit={d.search} noValidate>
        <Field label={t.registrationCheck.query} error={d.invalid}>
          {(p) => <Input {...p} value={d.query} onChange={(e) => d.onQuery(e.target.value)} />}
        </Field>
      </form>
      <LinkResults
        picked={d.picked}
        linkError={d.linkError}
        searchError={d.searchError}
        view={d.view}
        onPick={d.pick}
      />
    </Dialog>
  );
}
