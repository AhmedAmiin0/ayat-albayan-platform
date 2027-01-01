const guardian =
  'max-sm:flex max-sm:flex-[1_1_60%] max-sm:flex-wrap max-sm:items-center max-sm:gap-x-2.5 max-sm:text-xs max-sm:text-ink-2';

/**
 * Students' stacked-row order under 640px (DataTable `stacked`, docs/07 §6): name + status,
 * code / program / teacher, guardian + phone with WhatsApp and the profile chevron beside it.
 */
export const stacked = {
  name: 'max-sm:order-1 max-sm:flex-[1_1_60%] max-sm:text-base',
  // 60% + 35% leaves no room for the code: it starts line 2.
  status: 'max-sm:order-2 max-sm:basis-[35%] max-sm:text-end',
  code: 'max-sm:order-3 max-sm:text-ink-3',
  program: 'max-sm:order-4 max-sm:text-ink-3',
  teacher: 'max-sm:order-5 max-sm:text-ink-3',
  guardian: `max-sm:order-6 ${guardian}`,
  // Always visible (docs/07 §6): never hide the row's actions on phones.
  actions: 'max-sm:order-7 max-sm:ms-auto',
};

/**
 * While the list shows the girls who need a woman teacher, each row reads in the same four lines:
 * her name and status, the act and the chat, code and program, her family. Name and status share
 * the first line beside the tick box; the act's half keeps it out of that line.
 */
export const stackedGirls: typeof stacked = {
  ...stacked,
  name: 'max-sm:order-1 max-sm:min-w-0 max-sm:flex-[1_1_30%] max-sm:text-base',
  status: 'max-sm:order-2 max-sm:text-end',
  teacher: 'max-sm:order-3 max-sm:flex-[1_1_50%]',
  actions: 'max-sm:order-4 max-sm:ms-auto',
  code: 'max-sm:order-5 max-sm:text-ink-3',
  program: 'max-sm:order-6 max-sm:text-ink-3',
  guardian: `max-sm:order-7 ${guardian}`,
};
