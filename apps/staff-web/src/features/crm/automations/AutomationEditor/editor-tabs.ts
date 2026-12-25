import { t, type TabOption } from '@ab/web-kit';
import type { EditorTab } from './AutomationEditor.types';

const w = t.crm.automations;

export const TAB_ID = 'automation';

export const EDITOR_TABS: TabOption<EditorTab>[] = [
  { value: 'steps', label: w.tabs.steps },
  { value: 'runs', label: w.tabs.runs },
  { value: 'settings', label: w.tabs.settings },
];
