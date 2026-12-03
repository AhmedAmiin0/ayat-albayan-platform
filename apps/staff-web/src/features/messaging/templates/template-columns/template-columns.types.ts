import type { TemplateLineView, TemplateView } from '@ab/shared';
import type { WaLine } from '@ab/catalog';
import type { CrmStatusActionsProps } from '@/features/messaging/templates/crm/CrmStatusActions';
import type { SendFromCellProps } from '@/features/messaging/templates/lines/SendFromCell';
import type { PhoneMap } from '@/features/messaging/templates/lines/use-template-lines';

export interface TemplateColumnsInput {
  onSubmit: (tpl: TemplateView) => void;
  onMove: (tpl: TemplateView) => void;
  onEdit: (tpl: TemplateView) => void;
  /** Each number's formatted phone, when a lines check has run. */
  phones: PhoneMap;
  /** The server's facts for a number (a move to an unconfigured one is disabled). */
  factsOf: (line: WaLine) => TemplateLineView | undefined;
  onStarter: (tpl: TemplateView, on: boolean) => void;
  /** The key whose starter flag is being saved: its switch waits. */
  saving: string | null;
  /** docs/23c decision 9; the pick is confirmed by the caller. */
  sendFrom: Omit<SendFromCellProps, 'tpl'>;
  /** crm rows (docs/39): manual status fallback (`busyKey` saving) and the WABA name (meta too). */
  crmStatus: {
    busyKey: string | null;
    onSet: CrmStatusActionsProps['onSet'];
    onEditName: (tpl: TemplateView) => void;
  };
}
