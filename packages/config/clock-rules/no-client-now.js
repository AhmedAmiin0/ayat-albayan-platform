// docs/57 R16: «now» is the server's. Client code reads it from client-core's currentServerNow();
// only a *.timer.ts (today client-core's device-clock.timer.ts, deviceNowMs) may read the
// device clock, for UI timers. A bare `Date.now` reference counts: passing it on reads it later.
const isTimerFile = (filename) => /\.timer\.ts$/.test(filename ?? '');

const isDate = (node) => node?.type === 'Identifier' && node.name === 'Date';
const propertyName = (node) => (node.computed ? node.property.value : node.property.name);
const isDateNow = (node) => isDate(node.object) && propertyName(node) === 'now';
const isBareNewDate = (node) => isDate(node.callee) && node.arguments.length === 0;

export const noClientNowRule = {
  meta: {
    type: 'problem',
    docs: { description: 'No Date.now() or new Date() with no argument outside a *.timer.ts.' },
    schema: [],
    messages: {
      now: 'Read «now» with currentServerNow(); a UI timer uses deviceNowMs() (docs/57 R16).',
    },
  },
  create(context) {
    if (isTimerFile(context.filename)) return {};
    const report = (node) => context.report({ node, messageId: 'now' });
    return {
      MemberExpression: (node) => isDateNow(node) && report(node),
      NewExpression: (node) => isBareNewDate(node) && report(node),
    };
  },
};
