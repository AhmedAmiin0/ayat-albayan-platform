import { z } from 'zod';
import type { SettingDef } from '../../defs';

/** off: no draft at all; draft: a person asks for one and sends it; auto stays refused for now. */
export const CRM_ANSWER_MODES = ['off', 'draft', 'auto'] as const;
export const crmAnswerModeSchema = z.enum(CRM_ANSWER_MODES);

export const CRM_ANSWER_WHEN = ['outside_hours', 'always'] as const;
export const crmAnswerWhenSchema = z.enum(CRM_ANSWER_WHEN);

/** The provider that writes the drafts; its key lives in the integrations page (ANSWERS_API_KEY). */
export const CRM_ANSWER_PROVIDERS = ['claude'] as const;
export const crmAnswerProviderSchema = z.enum(CRM_ANSWER_PROVIDERS);

export const CRM_ANSWER_TONE_MAX = 1000;
export const CRM_ANSWER_MODEL_MAX = 100;

const answers = (name: string) =>
  ({
    module: 'crm',
    group: 'messaging',
    ownedBy: 'crm_answers',
    form: false,
    patch: false,
    labelKey: `crmAnswers.settings.${name}`,
  }) as const;

/**
 * docs/77 §8 «AI»: written only by PUT /crm/answers/settings (PATCH /settings never). Staff-only
 * values: nothing here is public, and the provider key is never a setting.
 */
export const CRM_ANSWER_SETTINGS = {
  crm_answers_mode: {
    ...answers('mode'),
    type: 'enum',
    default: 'off',
    options: CRM_ANSWER_MODES,
  },
  crm_answers_max_per_chat: {
    ...answers('maxPerChat'),
    type: 'int',
    default: 3,
    min: 1,
    max: 20,
  },
  crm_answers_when: {
    ...answers('when'),
    type: 'enum',
    default: 'outside_hours',
    options: CRM_ANSWER_WHEN,
  },
  crm_answers_families: { ...answers('families'), type: 'bool', default: false },
  crm_answers_provider: {
    ...answers('provider'),
    type: 'enum',
    default: 'claude',
    options: CRM_ANSWER_PROVIDERS,
  },
  crm_answers_tone: {
    ...answers('tone'),
    type: 'string',
    default: '',
    minLength: 0,
    maxLength: CRM_ANSWER_TONE_MAX,
  },
  /** Empty: the adapter's own model constant. */
  crm_answers_model: {
    ...answers('model'),
    type: 'string',
    default: '',
    minLength: 0,
    maxLength: CRM_ANSWER_MODEL_MAX,
  },
} as const satisfies Record<string, SettingDef>;

export const CRM_ANSWER_SETTING_KEYS = [
  'crm_answers_mode',
  'crm_answers_max_per_chat',
  'crm_answers_when',
  'crm_answers_families',
  'crm_answers_provider',
  'crm_answers_tone',
  'crm_answers_model',
] as const;
