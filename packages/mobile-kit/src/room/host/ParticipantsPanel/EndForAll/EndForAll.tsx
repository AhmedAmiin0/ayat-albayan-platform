import { t } from '../../../../lib/i18n/i18n';
import { Button, InlineConfirm } from '../../../../ui';
import type { EndForAllProps } from './EndForAll.types';

/** Asked first with the kit's InlineConfirm. */
export function EndForAll({ panel }: EndForAllProps) {
  const H = t.mobileRoom.host;
  if (!panel.canEnd) return null;
  if (!panel.ending) return <Button variant="danger" label={H.endAll} onPress={panel.askEnd} />;
  return (
    <InlineConfirm
      message={H.endConfirm}
      confirmLabel={panel.busy ? H.ending : H.endAction}
      cancelLabel={H.keep}
      tone="danger"
      busy={panel.busy}
      onConfirm={panel.confirmEnd}
      onCancel={panel.cancelEnd}
    />
  );
}
