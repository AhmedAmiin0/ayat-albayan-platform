import type { StepText } from '../step-text.types';

// Test-only: words that show which form of a line was chosen.

const forms = (word: string) => ({
  one: `${word} {names}`,
  two: `both ${word} {names}`,
  few: `${word}: {names}`,
  other: `${word}:: {names}`,
});
const plain = (word: string) => ({ one: word, two: `2 ${word}`, few: `n ${word}`, other: word });
export const TEXT: StepText = {
  words: {
    count: '{sent}/{total}',
    received: '{name} received.',
    receivedUntil: '{name} received, editable until {when}.',
    allSent: 'all received',
    pair: '{first} & {second}',
    left: forms('left'),
    failedLine: forms('failed'),
    failedEdit: forms('correction failed'),
    leave: {
      title: plain('title'),
      body: forms('waiting'),
      stay: plain('write'),
      leave: 'later',
      editTitle: 'correction',
      editBody: forms('not corrected'),
      editStay: 'back',
      failedStay: 'back to the report',
    },
  },
  separator: ', ',
  when: (at) => at.toISOString().slice(11, 16),
};
