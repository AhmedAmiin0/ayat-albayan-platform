import { formatClock } from '@ab/client-core';
import { t } from '../../../../../lib/i18n/i18n';
import { type, useTheme } from '../../../../../theme';
import { ltr } from '../../../../primitives/Ltr';
import type { ResumeLineProps, ResumeLineView } from './ResumeLine.types';

const isResuming = ({ position, from }: Omit<ResumeLineProps, 'onStartOver'>): boolean =>
  from > 0 && position > 0;

export function useResumeLine(props: ResumeLineProps): ResumeLineView {
  const { color } = useTheme();
  return {
    shown: isResuming(props),
    label: t.audioPlayer.resumeFrom.replace('{at}', ltr(formatClock(props.from))),
    row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    note: { fontSize: type.size.xs, color: color.ink3 },
    link: { fontSize: type.size.xs, color: color.lapis },
  };
}
