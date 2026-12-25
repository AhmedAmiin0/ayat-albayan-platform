import { crmPipelinesQuery } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@ab/web-kit';
import { useState } from 'react';
import { useCrmWrite } from '@/features/messaging/contacts';
import { dealCalls, useOpening, usePipelineOn } from '@/features/sales/pipeline/api';
import type { NameEdit, OrderTarget } from './StagesPage.types';
import { orderErrorText, orderWrite } from './stages-page.helpers';
import { useArchiveFlow } from './use-archive-flow';

/**
 * pipeline.manage with the section on: the list, the order buttons, the dialogs. A write that
 * answers after its dialog closed touches only its own opening; a refusal then shows on the page.
 */
export function useStagesPage() {
  const { can } = usePermissions();
  const shown = usePipelineOn() && can('pipeline.manage');
  const view = useQuery({ ...crmPipelinesQuery(dealCalls), enabled: shown });
  const shift = useCrmWrite(orderWrite);
  const [late, setLate] = useState<string | null>(null);
  const editing = useOpening<NameEdit>();
  const { onArchive, ...archive } = useArchiveFlow(setLate);
  const edit = (next: NameEdit) => {
    setLate(null);
    editing.show(next);
  };
  return {
    ...{ shown, view, editing: editing.value, ...archive },
    /** Bound to the opening drawn now, so a late answer can tell it is no longer open. */
    nameAnswers: answersOf(editing.n),
    error: orderErrorText(shift.error) ?? late,
    actions: {
      busy: shift.isPending,
      onShift: (target: OrderTarget, up: boolean) => {
        setLate(null);
        shift.mutate({ target, body: { shift: up ? 'up' : 'down' } });
      },
      onRename: (target: OrderTarget) => edit({ mode: 'rename', target }),
      onArchive: (target: OrderTarget) => {
        setLate(null);
        onArchive(target);
      },
      onNewStage: (pipelineId: string) => edit({ mode: 'newStage', pipelineId }),
    },
    newPipeline: () => edit({ mode: 'newPipeline' }),
    closeEditing: () => editing.show(null),
  };
  function answersOf(n: number) {
    return {
      onSaved: () => {
        if (editing.isOpen(n)) editing.show(null);
      },
      onFailed: (text: string) => {
        if (!editing.isOpen(n)) setLate(text);
      },
    };
  }
}
