import { t } from '../../../lib/i18n/i18n';
import { useTheme } from '../../../theme';
import * as look from './choice-row.style';
import type { ChoiceRowProps, ChoiceRowView } from './ChoiceRow.types';

const spoken = (...parts: (string | undefined)[]): string =>
  parts.filter((part) => part !== undefined).join(t.common.listSeparator);

export function useChoiceRow(props: ChoiceRowProps): ChoiceRowView {
  const { color } = useTheme();
  const { selected, disabled = false } = props;
  return {
    disabled,
    label: spoken(props.title, props.tag, props.subtitle),
    row: ({ pressed }) => look.rowStyle(color, { selected, disabled, pressed }),
    title: look.titleText(color),
    subtitle: look.subtitleText(color),
    tag: look.tagText(color),
    ring: look.ringStyle(color, selected),
    dot: look.dotStyle(color),
  };
}
