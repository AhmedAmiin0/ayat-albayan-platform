import { useAutomationWrite } from '@ab/client-core';
import { automationsListQuery } from '@ab/client-core';
import type { AutomationList } from '@ab/shared';
import { t, usePermissions } from '@ab/web-kit';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import {
  automationCalls,
  automationErrorText,
  automationWrites,
  useAutomationsOn,
} from '@/features/crm/automations/api';

/** The list (automation.manage): nothing is asked while the section is off. */
export function useAutomationsPage() {
  const on = useAutomationsOn();
  const { can } = usePermissions();
  const canManage = can('automation.manage');
  const query = useQuery({ ...automationsListQuery(automationCalls), enabled: on && canManage });
  const navigate = useNavigate();
  const create = useAutomationWrite(automationWrites.create);
  const start = () =>
    create.mutate(
      { name: t.crm.automations.new },
      {
        onSuccess: (made) =>
          void navigate({ to: '/admin/automations/$id', params: { id: made.id } }),
      },
    );
  return {
    on,
    canManage,
    query,
    isEmpty: (data: AutomationList) => data.items.length === 0,
    create: start,
    creating: create.isPending,
    error: automationErrorText(create.error),
  };
}
