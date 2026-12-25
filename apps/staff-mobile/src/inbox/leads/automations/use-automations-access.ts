import { crmSectionOn } from '@ab/settings';
import { t, usePublicConfig } from '@ab/mobile-kit';
import { useCrmViewer } from '@/inbox/leads/crm/use-crm-viewer';

/** crm_automations_enabled and the viewer's keys; a teacher never manages or stops one. */
export function useAutomationsAccess() {
  const on = crmSectionOn(usePublicConfig(), 'automations');
  const viewer = useCrmViewer();
  const staff = on && viewer.role !== null && viewer.role !== 'teacher';
  return {
    on,
    manage: staff && viewer.can('automation.manage'),
    send: staff && viewer.can('inbox.send'),
    offText: on ? t.crm.automations.noRight : t.common.notFound,
  };
}
