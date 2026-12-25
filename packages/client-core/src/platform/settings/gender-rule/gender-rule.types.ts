import type { genderRuleRoutes, GenderRuleView } from '@ab/settings';
import type { Call } from '../../../core/http';
import type { RouteQueryOptions } from '../../../core/query';

export type GenderRuleQuery = RouteQueryOptions<(typeof genderRuleRoutes)['view']>;

/** The texts `genderRule` of the signed-in person's language, as the settings page needs them. */
export type GenderRuleWords = Readonly<
  Record<
    | 'onlyWomen'
    | 'menToo'
    | 'hint'
    | 'stricterGirls'
    | 'looserBooking'
    | 'looserFilter'
    | 'holder'
    | 'changedMeanwhile',
    string
  >
>;

/** The two answers as a segmented control and a row of pills name them. */
export type AnswerKey = 'women' | 'both';

export interface RuleOption {
  value: AnswerKey;
  label: string;
}

export interface RuleChoice {
  view: GenderRuleView;
  /** The answer picked on the page, saved or not. */
  chosen: boolean;
  words: GenderRuleWords;
}

export interface SaveErrorWords {
  /** The rule as it stands now. */
  on: boolean;
  words: GenderRuleWords;
  /** The page's own words for a save that failed. */
  failed: string;
}

export interface GenderRuleEdit {
  call: Call;
  view: GenderRuleView;
  onSaved: (now: GenderRuleView) => void;
}

export interface GenderRuleEditor {
  chosen: boolean;
  choose: (on: boolean) => void;
  /** Another answer than the saved one is picked. */
  canSave: boolean;
  isSaving: boolean;
  /** The looser answer waits for its second yes. */
  isAsking: boolean;
  error: unknown;
  submit: () => void;
  confirm: () => void;
  stopAsking: () => void;
  /** Back to the saved answer. */
  reset: () => void;
}
