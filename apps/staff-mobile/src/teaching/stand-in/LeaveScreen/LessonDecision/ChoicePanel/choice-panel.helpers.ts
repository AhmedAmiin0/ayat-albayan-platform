import type { LeaveChoice } from '@ab/shared';
import type { ComponentType } from 'react';
import type { ChoicePanelProps } from './ChoicePanel.types';
import { MoveChoice } from './MoveChoice';
import { StandInChoice } from './StandInChoice';

const Nothing = (): null => null;

/** What each choice still asks; a cancel and «as usual» ask nothing. */
export const PANEL: Readonly<Record<LeaveChoice, ComponentType<ChoicePanelProps>>> = {
  stand_in: StandInChoice,
  move: MoveChoice,
  cancel: Nothing,
  keep: Nothing,
};
