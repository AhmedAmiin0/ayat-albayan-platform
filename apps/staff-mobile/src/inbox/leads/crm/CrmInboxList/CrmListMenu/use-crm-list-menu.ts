import { crmInboxTeamQuery, invalidateKeys } from '@ab/client-core';
import {
  crmInboxPreviewRoleSchema,
  type CrmInboxAvailability,
  type CrmInboxTeam,
} from '@ab/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { t, type FilterPill } from '@ab/mobile-kit';
import { crmCalls, crmWrites } from '@/inbox/leads/crm/crm-api';
import type { CrmViewer } from '@/inbox/leads/crm/crm.types';
import { crmScope, useCrmPreview } from '@/inbox/leads/crm/crm-scope';
import { useCrmViewer } from '@/inbox/leads/crm/use-crm-viewer';

const ROLES = t.crm.inbox.screen.roles;
const OWN = 'admin';

const VIEWS: FilterPill<string>[] = [
  { value: OWN, label: ROLES.admin },
  { value: 'sales', label: ROLES.sales },
  { value: 'teacher', label: ROLES.teacher },
];

/** The viewer's own «available» as the team strip has it; a new profile is available. */
const mineIn = (team: CrmInboxTeam | undefined, me: string | null): boolean =>
  team?.people.find((p) => p.id === me)?.available ?? true;

/** The availability switch: for who claims or assigns, never in a preview. */
function useAvailability(viewer: CrmViewer, preview: boolean) {
  const client = useQueryClient();
  const allowed = !preview && (viewer.can('inbox.claim') || viewer.can('inbox.assign'));
  const team = useQuery({ ...crmInboxTeamQuery(crmCalls), enabled: viewer.can('inbox.assign') });
  const [saved, setSaved] = useState<boolean | null>(null);
  const save = useMutation({
    mutationFn: (body: CrmInboxAvailability) => crmWrites.availability.mutationFn(body),
    onSuccess: (answer) => {
      setSaved(answer.available);
      return invalidateKeys(client, crmWrites.availability.staleKeys(answer));
    },
  });
  const change = (available: boolean) => save.mutate({ available });
  const value = saved ?? mineIn(team.data, viewer.id);
  return allowed ? { value, busy: save.isPending, change } : null;
}

/** The preview choice and the availability switch: each only for who holds its keys. */
export function useCrmListMenu() {
  const viewer = useCrmViewer();
  const preview = useCrmPreview();
  const [open, setOpen] = useState(false);
  const availability = useAvailability(viewer, preview !== undefined);
  const canPreview = viewer.can('inbox.preview_as');
  const pick = (value: string) => {
    crmScope.getState().setPreview(crmInboxPreviewRoleSchema.safeParse(value).data);
    setOpen(false);
  };
  return {
    shown: canPreview || availability !== null,
    open,
    show: () => setOpen(true),
    close: () => setOpen(false),
    preview: canPreview ? { views: VIEWS, value: preview ?? OWN, pick } : null,
    availability,
  };
}
