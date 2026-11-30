import { noApiPairRule } from './no-api-pair.js';
import { noApiPathLiteralRule } from './no-api-path-literal.js';
import { routeFromContractRule } from './route-from-contract.js';

export { noApiPairRule, noApiPathLiteralRule, routeFromContractRule };

export const contractRules = {
  'route-from-contract': routeFromContractRule,
  'no-api-path-literal': noApiPathLiteralRule,
  'no-api-pair': noApiPairRule,
};
