import { Toast } from '@ab/web-kit';
import { EditTemplateDialog } from '@/features/messaging/templates/edit/EditTemplateDialog';
import { CrmNameDialog } from '@/features/messaging/templates/crm/CrmNameDialog';
import { LineDialogs } from './LineDialogs';
import { TemplateNumberDialog } from '@/features/messaging/templates/numbers/TemplateNumberDialog';
import type { TemplateDialogsProps } from './TemplateDialogs.types';

export function TemplateDialogs({ h }: TemplateDialogsProps) {
  const { a, pick, crmName, editing } = h;
  return (
    <>
      <LineDialogs h={h} />
      {pick.picking && (
        <TemplateNumberDialog
          pick={pick.picking}
          numbers={h.numbers}
          busy={pick.busy}
          onConfirm={pick.confirm}
          onClose={() => pick.setPicking(null)}
        />
      )}
      {crmName.editing && (
        <CrmNameDialog
          template={crmName.editing}
          busy={crmName.save.isPending}
          onSave={(input) => crmName.save.mutate(input)}
          onClose={() => crmName.setEditing(null)}
        />
      )}
      {editing && (
        <EditTemplateDialog
          tpl={editing}
          mode="admin"
          onSaved={h.onEdited}
          onClose={() => h.setEditing(null)}
        />
      )}
      {a.notice && <Toast {...a.notice} onDismiss={() => a.setNotice(null)} />}
    </>
  );
}
