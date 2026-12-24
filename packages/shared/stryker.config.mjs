// Mutation tests of the CRM and staff paper decisions (docs/77 §4, §5, docs/81 §6; rule 14):
// `pnpm --filter @ab/shared mutation:crm`. Only these files are mutated; their own tests run.
const UNIT = 'src/messaging/chat/crm';

export default {
  testRunner: 'vitest',
  vitest: { configFile: 'vitest.config.mts' },
  mutate: [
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
    'src/people/staff/papers/last-day/last-day.ts',
    'src/people/staff/papers/last-day/has-left.ts',
    'src/people/staff/papers/paper-state/paper-state.ts',
    'src/people/staff/papers/reminders/reminders-due.ts',
    'src/people/staff/papers/papers-chip/papers-chip.ts',
    'src/people/staff/records/contracts/contract-state.ts',
  ],
  plugins: ['@stryker-mutator/vitest-runner'],
  coverageAnalysis: 'perTest',
  reporters: ['clear-text', 'progress'],
  thresholds: { high: 90, low: 80, break: 80 },
  tempDirName: 'stryker-tmp',
  cleanTempDir: 'always',
};
