import { defineRoute } from '@ab/core';
import { genderRuleSaveSchema, genderRuleViewSchema } from './gender-rule.schemas';

const path = '/settings/gender-rule';
const tags = ['settings'] as const;

/** The only writer of the setting gender_rule. The API lets nobody but the system admin save it. */
export const genderRuleRoutes = {
  view: defineRoute({
    method: 'GET',
    path,
    response: genderRuleViewSchema,
    permissions: ['settings.read'],
    tags,
  }),
  save: defineRoute({
    method: 'PUT',
    path,
    body: genderRuleSaveSchema,
    response: genderRuleViewSchema,
    permissions: ['settings.read'],
    tags,
  }),
};
