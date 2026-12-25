// The CRM decisions (docs/77 §4, §5) and what decides a mark in a quiz.
import { mutationConfig, NO_LOGIC } from '@ab/testing/stryker';

const UNIT = 'src/messaging/chat/crm';
const QUIZZES = 'src/learning/quizzes';

export const DECISIONS = [
  `${UNIT}/contacts/contact-links.ts`,
  `${UNIT}/contacts/contact-type/contact-type.ts`,
  `${UNIT}/contacts/merge-rule/merge-rule.ts`,
  `${UNIT}/contacts/field-value/field-value.ts`,
  `${UNIT}/contacts/field-value/field-date.ts`,
  ...['code-points', 'utf8', 'windows-1256', 'decode-csv', 'parse-csv'].map(
    (file) => `${UNIT}/contacts/csv/${file}.ts`,
  ),
  ...[
    'guess-targets',
    'row/local-phone',
    'row/normalize-handle',
    'row/read-row',
    'fold-repeats',
    'plan-import',
    'plan-keys',
    'fates/summarize-plan',
    'fates/import-fate',
    'row/row-refusals',
    'unique',
  ].map((file) => `${UNIT}/contacts/import-rows/${file}.ts`),
  `${UNIT}/sections/crm-sections.ts`,
  `${UNIT}/inbox/conversation-status/conversation-status.ts`,
  `${UNIT}/inbox/assign-turn/assign-turn.ts`,
  `${UNIT}/inbox/multi-copy/multi-copy.ts`,
  `${UNIT}/inbox/inbox-tabs/inbox-tabs.ts`,
  'src/messaging/chat/reply-window/reply-window.ts',
  `${QUIZZES}/**/*.ts`,
  `!${QUIZZES}/schemes/ready-kinds.ts`,
  ...NO_LOGIC,
];

export default mutationConfig({
  mutate: DECISIONS,
  vitest: { configFile: 'vitest.mutation.config.mts', related: false },
});
