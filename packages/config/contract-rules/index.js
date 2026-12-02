import { noApiPairRule } from './no-api-pair.js';
import { noApiPathLiteralRule } from './no-api-path-literal.js';
import { queryKeyFactoryRule } from './query-key-factory.js';
import { routeFromContractRule } from './route-from-contract.js';

export { noApiPairRule, noApiPathLiteralRule, queryKeyFactoryRule, routeFromContractRule };

export const contractRules = {
  'route-from-contract': routeFromContractRule,
  'no-api-path-literal': noApiPathLiteralRule,
  'no-api-pair': noApiPairRule,
  'query-key-factory': queryKeyFactoryRule,
};
