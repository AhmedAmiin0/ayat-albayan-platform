// docs/62 part 3 §3b: web and phone code asks through one function, call({ … }); the old
// pair and its no-login twins are gone, so no import or member may bring them back.
const PAIR = new Set(['apiFetch', 'apiSend', 'publicApiFetch', 'publicApiSend']);

const nameOf = (node) => node?.name ?? node?.value;
const isPair = (node) => PAIR.has(nameOf(node));

export const noApiPairRule = {
  meta: {
    type: 'problem',
    docs: { description: 'No import or member named apiFetch, apiSend or their public twins.' },
    schema: [],
    messages: { pair: 'Use call({ … }) or publicCall({ … }) in place of the old api pair.' },
  },
  create(context) {
    const report = (key) => isPair(key) && context.report({ node: key, messageId: 'pair' });
    return {
      ImportSpecifier: (node) => report(node.imported),
      ExportSpecifier: (node) => report(node.local),
      MemberExpression: (node) => report(node.property),
      Property: (node) => report(node.key),
      TSPropertySignature: (node) => report(node.key),
      TSMethodSignature: (node) => report(node.key),
    };
  },
};
