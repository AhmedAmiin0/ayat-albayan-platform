import { createElement } from 'react';
import { PANEL } from './choice-panel.helpers';
import type { ChoicePanelProps } from './ChoicePanel.types';

/** The rest of the chosen decision: a teacher, a time, or nothing. */
export function ChoicePanel(props: ChoicePanelProps) {
  return createElement(PANEL[props.draft.choice], props);
}
