import { t } from '../../../../lib/i18n/i18n';
import { InlineConfirm } from '../../../../ui';
import type { KickConfirmProps } from './KickConfirm.types';

export function KickConfirm({ panel }: KickConfirmProps) {
  const K = t.classroom.kick;
  const who = panel.kick;
  if (!who) return null;
  return (
    <InlineConfirm
      message={`${K.title.replace('{name}', who.name)} ${K.body}`}
      confirmLabel={panel.busy ? K.busy : K.confirm}
      tone="danger"
      busy={panel.busy}
      onConfirm={panel.confirmKick}
      onCancel={panel.cancelKick}
    />
  );
}
