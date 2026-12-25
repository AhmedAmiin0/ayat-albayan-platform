import type { CrmAnswerSettings, CrmAnswerSettingsSave } from '@ab/shared';
import type { AnswersSettingsValues } from './settings.types';

export const settingsView = (
  v: AnswersSettingsValues,
  key: CrmAnswerSettings['key'],
): CrmAnswerSettings => ({
  mode: v.crm_answers_mode,
  max_per_chat: v.crm_answers_max_per_chat,
  when: v.crm_answers_when,
  families: v.crm_answers_families,
  provider: v.crm_answers_provider,
  tone: v.crm_answers_tone,
  model: v.crm_answers_model,
  key,
});

export const settingsWrite = (b: CrmAnswerSettingsSave): Partial<AnswersSettingsValues> => ({
  crm_answers_mode: b.mode,
  crm_answers_max_per_chat: b.max_per_chat,
  crm_answers_when: b.when,
  crm_answers_families: b.families,
  crm_answers_provider: b.provider,
  crm_answers_tone: b.tone,
  crm_answers_model: b.model,
});
