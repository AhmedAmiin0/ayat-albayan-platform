import { t, type, useTheme } from '@ab/mobile-kit';
import type { ChatList } from '@ab/shared';

export function useListCheckRow(list: ChatList) {
  const { color } = useTheme();
  const rule = list.auto_rule ? t.inbox.lists.autoRule[list.auto_rule] : null;
  return {
    rule,
    hint: rule ? `${t.inbox.lists.auto}. ${rule}` : undefined,
    count: t.inbox.lists.count.replace('{n}', String(list.count)),
    nameStyle: {
      flexShrink: 1,
      fontFamily: type.ui[500],
      fontSize: type.size.body,
      lineHeight: type.lineHeight(type.size.body),
      color: color.ink,
    },
    ruleStyle: {
      fontFamily: type.ui[400],
      fontSize: type.size.xs,
      lineHeight: type.lineHeight(type.size.xs),
      color: color.ink3,
    },
    countStyle: {
      fontFamily: type.ui[400],
      fontSize: type.size.xs,
      color: color.ink3,
      fontVariant: ['tabular-nums' as const],
    },
  };
}
