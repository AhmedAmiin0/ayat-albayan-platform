import { chatListAutoRuleSchema, chatListNameKey } from '@ab/shared';
import { t } from '@ab/web-kit';
import { z } from 'zod';

/** The names migration 20261025000710 gave the automatic lists, stored as data in Arabic. */
const SEEDED_NAME = z
  .record(chatListAutoRuleSchema, z.string())
  .readonly()
  .decode({ subscribed: 'مشترك', teachers: 'معلم' });

const BY_KEY = new Map(
  chatListAutoRuleSchema.options.map((rule) => [chatListNameKey(SEEDED_NAME[rule]), rule]),
);

/** An automatic list still under its seeded name reads in the page language; any other as typed. */
export function listLabel(name: string): string {
  const rule = BY_KEY.get(chatListNameKey(name));
  return rule ? t.inbox.lists.autoName[rule] : name;
}
