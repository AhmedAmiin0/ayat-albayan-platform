import { t, type, useTheme } from '@ab/mobile-kit';
import type { SummaryColumnProps } from './SummaryColumn.types';

type Color = ReturnType<typeof useTheme>['color'];

const columnStyles = (color: Color, { act }: Pick<SummaryColumnProps, 'act'>) => ({
  dotStyle: {
    position: 'absolute' as const,
    end: '100%' as const,
    top: 10.5,
    marginEnd: 6,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: color.act,
  },
  countStyle: {
    fontFamily: type.ui[700],
    fontSize: 22,
    lineHeight: 28,
    color: act ? color.act : color.ink,
    fontVariant: ['tabular-nums' as const],
  },
  labelStyle: {
    alignSelf: 'stretch' as const,
    textAlign: 'center' as const,
    fontFamily: type.ui[500],
    fontSize: type.size['2xs'],
    lineHeight: 18,
    color: color.ink3,
  },
});

export function useSummaryColumn(props: SummaryColumnProps) {
  const { color } = useTheme();
  const { value, count, label, active, onFilter } = props;
  const words = active && value !== 'all' ? t.today.summaryFilterActive : t.today.summaryFilter;
  return {
    a11yLabel: words.replace('{n}', String(count)).replace('{label}', label),
    press: () => onFilter(active ? 'all' : value),
    pressStyle: ({ pressed }: { pressed: boolean }) => {
      const idle = pressed ? color.sunk : 'transparent';
      return {
        flex: 1,
        minHeight: 56,
        marginHorizontal: 4,
        paddingHorizontal: 4,
        borderRadius: 14,
        alignItems: 'center' as const,
        justifyContent: 'center' as const,
        backgroundColor: active ? color.lapisWash : idle,
      };
    },
    ...columnStyles(color, props),
  };
}
