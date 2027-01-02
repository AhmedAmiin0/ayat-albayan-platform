import type { RenewalPreview, RenewalPreviewRow } from '@ab/shared';
import { t } from '@ab/web-kit';
import { fillText } from '@/features/messaging/notification-rules/rule-text';
import { stateOf } from './RenewalPreviewLine';
import type { PreviewGroup, PreviewKind } from './RenewalPreviewList.types';

const P = t.paymentLinks.auto.preview;

const KINDS = ['send', 'asks', 'silent'] as const satisfies readonly PreviewKind[];
const KIND_OF = { goes: 'send', asks: 'asks', done: 'silent', ended: 'silent' } as const;

const isKind =
  (kind: PreviewKind) =>
  (row: RenewalPreviewRow): boolean =>
    KIND_OF[stateOf(row.verdict)] === kind;

/** The list in its groups, each in the order of the answer; an empty one is left out. */
export const groupsOf = ({ rows }: RenewalPreview): PreviewGroup[] =>
  KINDS.map((kind) => ({ kind, rows: rows.filter(isKind(kind)) })).filter(
    (group) => group.rows.length > 0,
  );

export const countsText = ({ rows }: RenewalPreview): string =>
  KINDS.map((kind) => `${P.counts[kind]}: ${String(rows.filter(isKind(kind)).length)}`).join(' · ');

/** null while every package has its line. */
export const notAllText = ({ rows, total }: RenewalPreview): string | null =>
  total > rows.length ? fillText(P.notAllShown, { total: String(total) }) : null;

export const isEmptyPreview = ({ rows }: RenewalPreview): boolean => rows.length === 0;
