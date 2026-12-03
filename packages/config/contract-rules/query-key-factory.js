// docs/57 G3 and docs/62: a query key is built in one place, so invalidating a domain root reaches
// every query under it. An array written at the call site must start by spreading pathKey/listKey,
// a `<domain>Keys` factory of a *.keys.ts file, a route's own key (route.key.of / route.key.all)
// or a routeQuery() result's queryKey. A *.keys.ts file is where the literals live.
const PATH_HELPERS = new Set(['pathKey', 'listKey']);
const FACTORY = /Keys$/;
const ROUTE_KEY_PARTS = new Set(['all', 'of']);

const keyName = (prop) => prop.key?.name ?? prop.key?.value;
const isKeysFile = (filename) => /\.keys\.ts$/.test(filename ?? '');

const memberName = (node) => node.property?.name;
const isRouteKey = (node) =>
  ROUTE_KEY_PARTS.has(memberName(node)) && memberName(node.object ?? {}) === 'key';

/** Walks a member/call chain down to its root, reporting whether a link names a key. */
function chainOf(node) {
  const links = [];
  let current = node;
  while (current.type === 'MemberExpression' || current.type === 'CallExpression') {
    links.push(current);
    current = current.type === 'MemberExpression' ? current.object : current.callee;
  }
  return { links, root: current };
}

const namesKey = (link) =>
  link.type === 'MemberExpression' && (memberName(link) === 'queryKey' || isRouteKey(link));

/** The checks of one file: `imports` (local names) and `locals` (name → initializer). */
function makeAccepted({ imports, locals }) {
  const memo = new Map();
  const local = (name) => {
    if (!memo.has(name)) memo.set(name, false).set(name, accepted(locals.get(name)));
    return memo.get(name);
  };
  // A parameter or global is a key handed in: it is checked where the caller builds it.
  const identifier = (node) => {
    if (imports.has(node.name)) return FACTORY.test(node.name);
    return locals.has(node.name) ? local(node.name) : true;
  };
  const call = (node) =>
    node.callee.type === 'Identifier' ? PATH_HELPERS.has(node.callee.name) : chain(node);
  const chain = (node) => {
    const { links, root } = chainOf(node);
    return links.some(namesKey) || (root.type === 'Identifier' && identifier(root));
  };
  const array = (node) =>
    node.elements[0]?.type === 'SpreadElement' && accepted(node.elements[0].argument);
  const BY_TYPE = {
    Identifier: identifier,
    CallExpression: call,
    MemberExpression: chain,
    ArrayExpression: array,
  };
  function accepted(node) {
    return BY_TYPE[node?.type]?.(node) ?? false;
  }
  // A key value that is no array was built elsewhere: only a local array constant is a literal.
  const isLiteral = (node) =>
    node.type === 'Identifier' && locals.get(node.name)?.type === 'ArrayExpression';
  const TOP = {
    ArrayExpression: array,
    Identifier: (node) => !isLiteral(node) || array(locals.get(node.name)),
  };
  return (node) => TOP[node.type]?.(node) ?? true;
}

const importNames = (node) => node.specifiers.map((spec) => spec.local.name);

export const queryKeyFactoryRule = {
  meta: {
    type: 'problem',
    docs: { description: 'A query key comes from pathKey/listKey, a keys factory or a route.' },
    schema: [],
    messages: {
      literal: 'Build the key with pathKey/listKey, a *.keys.ts factory or route.key.',
    },
  },
  create(context) {
    if (isKeysFile(context.filename)) return {};
    const imports = new Set();
    const locals = new Map();
    const keys = [];
    return {
      ImportDeclaration(node) {
        importNames(node).forEach((name) => imports.add(name));
      },
      VariableDeclarator(node) {
        if (node.id.type === 'Identifier' && node.init) locals.set(node.id.name, node.init);
      },
      Property(node) {
        if (!node.computed && keyName(node) === 'queryKey') keys.push(node.value);
      },
      'Program:exit'() {
        const accepted = makeAccepted({ imports, locals });
        keys
          .filter((value) => !accepted(value))
          .forEach((node) => context.report({ node, messageId: 'literal' }));
      },
    };
  },
};
