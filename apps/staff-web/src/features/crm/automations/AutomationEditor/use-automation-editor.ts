import { automationQuery } from '@ab/client-core';
import { usePermissions, useNarrow } from '@ab/web-kit';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { automationCalls, useAutomationsOn } from '@/features/crm/automations/api';
import type { EditorTab } from './AutomationEditor.types';
import { useEditorDraft } from './use-editor-draft';
import { useEditorWrites } from './use-editor-writes';

/** One automation: its draft, live version, problems, log and settings (automation.manage). */
export function useAutomationEditor(id: string) {
  const on = useAutomationsOn();
  const { can } = usePermissions();
  const canManage = can('automation.manage');
  const query = useQuery({ ...automationQuery(automationCalls, id), enabled: on && canManage });
  const draft = useEditorDraft(query.data?.draft);
  const writes = useEditorWrites({ detail: query.data, draft });
  const [tab, setTab] = useState<EditorTab>('steps');
  const [testing, setTesting] = useState(false);
  const jump = (key: string | null) => {
    setTab('steps');
    draft.pick(key);
  };
  return {
    on,
    canManage,
    query,
    detail: query.data,
    draft,
    writes,
    tab,
    setTab,
    testing,
    openTest: () => setTesting(true),
    closeTest: () => setTesting(false),
    jump,
    narrow: useNarrow(),
  };
}
