import { Button, Dialog, t } from '@ab/web-kit';
import { SubmitTarget } from '@/features/messaging/templates/numbers/SubmitTarget';
import { templateName } from '@/features/messaging/templates/template-cells';
import type { SubmitTemplateDialogProps } from './SubmitTemplateDialog.types';
import { TemplateButtons } from './TemplateButtons';
import { TemplateParams } from './TemplateParams';

/**
 * The explicit confirm before a template goes to Meta for review (T3): the admin sees the exact
 * text, footer, variables and buttons that will be submitted, and the number (WABA) it goes to.
 * Never automatic.
 */
export function SubmitTemplateDialog(props: SubmitTemplateDialogProps) {
  const { template: tpl, busy, onClose } = props;
  return (
    <Dialog
      title={t.templates.submit}
      glyph={{ tone: 'act', shape: 'hollow' }}
      description={t.templates.submitConfirm.replace('{name}', templateName(tpl.key))}
      onClose={onClose}
      layout="center"
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button disabled={busy} onClick={props.onConfirm}>
            {busy ? t.common.saving : t.templates.submitConfirmYes}
          </Button>
        </>
      }
    >
      <dl className="grid gap-3 text-sm">
        <SubmitTarget line={tpl.line} phone={props.phone} provider={props.facts?.provider} />
        <div className="grid gap-1">
          <dt className="text-xs font-semibold text-ink-3">{t.templates.body}</dt>
          <dd className="rounded-md bg-sunk px-3.5 py-2.5 whitespace-pre-wrap">{tpl.body_ar}</dd>
        </div>
        {tpl.footer_ar && (
          <div className="grid gap-1">
            <dt className="text-xs font-semibold text-ink-3">{t.templates.footer}</dt>
            <dd>{tpl.footer_ar}</dd>
          </div>
        )}
        <TemplateParams params={tpl.params} />
        <TemplateButtons buttons={tpl.buttons} />
        <div className="grid gap-1">
          <dt className="text-xs font-semibold text-ink-3">{t.templates.category}</dt>
          <dd>{t.enums.templateCategory[tpl.category]}</dd>
        </div>
      </dl>
    </Dialog>
  );
}
