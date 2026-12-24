import { crmPipelinesQuery } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@ab/web-kit';
import { useState } from 'react';
import { useCrmWrite } from '@/features/messaging/contacts';
import { dealCalls, usePipelineOn } from '@/features/sales/pipeline/api';
import type { NameEdit, OrderTarget } from './StagesPage.types';
import { orderErrorText, orderWrite } from './stages-page.helpers';

/** pipeline.manage with the section on: the list, the order buttons, the dialogs. */
export function useStagesPage() {
  const { can } = usePermissions();
  const shown = usePipelineOn() && can('pipeline.manage');
  const view = useQuery({ ...crmPipelinesQuery(dealCalls), enabled: shown });
  const shift = useCrmWrite(orderWrite);
  const archive = useCrmWrite(orderWrite, { onAnswer: () => setArchiving(null) });
  const [editing, setEditing] = useState<NameEdit | null>(null);
  const [archiving, setArchiving] = useState<OrderTarget | null>(null);
  return {
    ...{ shown, view, editing, archiving },
    error: orderErrorText(shift.error),
    archiveError: orderErrorText(archive.error),
    archiveBusy: archive.isPending,
    actions: {
      busy: shift.isPending,
      onShift: (target: OrderTarget, up: boolean) =>
        shift.mutate({ target, body: { shift: up ? 'up' : 'down' } }),
      onRename: (target: OrderTarget) => setEditing({ mode: 'rename', target }),
      onArchive: (target: OrderTarget) => {
        archive.reset();
        setArchiving(target);
      },
      onNewStage: (pipelineId: string) => setEditing({ mode: 'newStage', pipelineId }),
    },
    newPipeline: () => setEditing({ mode: 'newPipeline' }),
    closeEditing: () => setEditing(null),
    closeArchiving: () => setArchiving(null),
    confirmArchive: (target: OrderTarget) => archive.mutate({ target, body: { archived: true } }),
  };
}
