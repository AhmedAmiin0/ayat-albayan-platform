import { showsGirls } from '@ab/client-core';
import type { GenderRuleView } from '@ab/settings';
import { t } from '@ab/mobile-kit';
import type { SavedNotice } from './SavedNote.types';

/** No kind in the address: the page lists every kind of student. */
export const GIRLS_PAGE = '/students?woman=needed';

export const plainNotice = (text: string): SavedNotice => ({ text, leadsToGirls: false });

export const ruleNotice = (now: GenderRuleView): SavedNotice => ({
  text: t.settingsValues.savedNamed.replace('{name}', t.genderRule.name),
  leadsToGirls: showsGirls(now),
});
