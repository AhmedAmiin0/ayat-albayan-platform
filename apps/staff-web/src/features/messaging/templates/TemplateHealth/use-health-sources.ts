import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@ab/web-kit';
import { numbersQuery } from '@/features/messaging/numbers';
import { templatesQuery } from '@/features/messaging/templates/api';
import { useCrmName } from '@/features/messaging/templates/crm/use-crm-name';
import { useCrmStatus } from '@/features/messaging/templates/crm/use-crm-status';
import { useTemplateActions } from '@/features/messaging/templates/use-template-actions';
import { useTemplateLines } from '@/features/messaging/templates/lines/use-template-lines';
import { useTemplateNumber } from '@/features/messaging/templates/numbers/use-template-number';

/** The templates, both lines, the row actions and the dialogs' hooks the page reads. */
export function useHealthSources() {
  const templates = useQuery(templatesQuery);
  const lines = useTemplateLines();
  const a = useTemplateActions();
  const { can } = usePermissions();
  const manage = can('templates.manage');
  const numbers = useQuery({ ...numbersQuery, enabled: can('settings.read') }).data;
  const pick = useTemplateNumber(a.setNotice);
  const crmStatus = useCrmStatus(a.setNotice);
  const crmName = useCrmName(a.setNotice);
  return { templates, lines, a, manage, numbers, pick, crmStatus, crmName };
}
