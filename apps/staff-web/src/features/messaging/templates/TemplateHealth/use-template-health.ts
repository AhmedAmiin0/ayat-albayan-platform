import { useState } from 'react';
import type { TemplateView } from '@ab/shared';
import { t } from '@ab/web-kit';
import { templateColumns } from '@/features/messaging/templates/template-columns';
import { useHealthSources } from './use-health-sources';

const isUnapproved = (tpl: TemplateView): boolean => tpl.status !== 'approved';

export function useTemplateHealth() {
  const src = useHealthSources();
  const { a, lines, pick, crmStatus, crmName } = src;
  const [editing, setEditing] = useState<TemplateView | null>(null);
  const { setSubmitting, setMoving, toggleStarter, savingStarter } = a;
  const { setPicking, busy: pickBusy } = pick;
  const { busyKey, onSet } = crmStatus;
  const { setEditing: onEditName } = crmName;
  const columns = templateColumns({
    onSubmit: setSubmitting,
    onMove: setMoving,
    onEdit: setEditing,
    onStarter: (tpl, on) => toggleStarter({ key: tpl.key, on }),
    saving: savingStarter,
    phones: lines.phones,
    factsOf: lines.factsOf,
    sendFrom: {
      numbers: src.numbers,
      manage: src.manage,
      busy: pickBusy,
      onPick: (template, numberId) => setPicking({ template, numberId }),
    },
    crmStatus: { busyKey, onSet, onEditName },
  });
  const onEdited = (saved: TemplateView) => {
    setEditing(null);
    const text = saved.status === 'pending' ? t.templates.edit.saved : t.templates.edit.savedLocal;
    a.setNotice({ message: text.replace('{name}', saved.key) });
  };
  const rows = src.templates.data ?? [];
  const needsAttention = rows.some(isUnapproved);
  return { ...src, rows, needsAttention, editing, setEditing, columns, onEdited };
}
