import { genderRuleRoutes } from '@ab/settings';
import type { Call } from '../../../core/http';
import { routeQuery } from '../../../core/query';
import type { GenderRuleQuery } from './gender-rule.types';

export const genderRuleKeys = genderRuleRoutes.view.key;

/** Who teaches the girls, who may change that, and how many girls a man teaches now. */
export const genderRuleQuery = (call: Call): GenderRuleQuery =>
  routeQuery(call, genderRuleRoutes.view, {});
