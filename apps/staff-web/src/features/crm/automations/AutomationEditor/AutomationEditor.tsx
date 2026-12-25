import { FormAlert, QueryState, t, TabPanel, Tabs, WarnLine } from '@ab/web-kit';
import { AutomationsOff } from '@/features/crm/automations/AutomationsOff';
import type { AutomationEditorProps } from './AutomationEditor.types';
import { EDITOR_TABS, TAB_ID } from './editor-tabs';
import { EditorHead } from './EditorHead';
import { ProblemList } from './ProblemList';
import { RunLog } from './RunLog';
import { SettingsTab } from './SettingsTab';
import { StepsView } from './StepsView';
import { TestDialog } from './TestDialog';
import { useAutomationEditor } from './use-automation-editor';

/** One automation: its head, problems, and the tabs «الخطوات», «سجل التشغيل», «الإعدادات». */
export function AutomationEditor({ id }: AutomationEditorProps) {
  const v = useAutomationEditor(id);
  if (!v.on) return <AutomationsOff />;
  if (!v.canManage) return <FormAlert>{t.crm.automations.noRight}</FormAlert>;
  return (
    <QueryState query={v.query} rows={8} errorText={t.crm.automations.error}>
      {(detail) => (
        <div className="grid gap-3">
          <EditorHead detail={detail} writes={v.writes} dirty={v.draft.dirty} onTest={v.openTest} />
          {detail.imported && <WarnLine message={t.crm.automations.imported} />}
          <ProblemList problems={detail.problems} onJump={v.jump} />
          <Tabs
            label={t.crm.automations.title}
            tabs={EDITOR_TABS}
            value={v.tab}
            onChange={v.setTab}
            idPrefix={TAB_ID}
          />
          <TabPanel idPrefix={TAB_ID} value={v.tab}>
            {v.tab === 'steps' && (
              <StepsView draft={v.draft} problems={detail.problems} narrow={v.narrow} />
            )}
            {v.tab === 'runs' && <RunLog id={detail.id} />}
            {v.tab === 'settings' && <SettingsTab draft={v.draft} />}
          </TabPanel>
          {v.testing && <TestDialog id={detail.id} onClose={v.closeTest} />}
        </div>
      )}
    </QueryState>
  );
}
