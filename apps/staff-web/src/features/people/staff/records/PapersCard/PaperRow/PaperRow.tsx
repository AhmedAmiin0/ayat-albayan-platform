import { Button, Icon, IconButton, t } from '@ab/web-kit';
import { IconTile, kindIcon } from '@/features/people/staff/IconTile';
import { OpenPaper } from '@/features/people/staff/records/PapersCard/OpenPaper';
import {
  detailText,
  paperName,
  stateText,
} from '@/features/people/staff/records/PapersCard/paper-text';
import { StatePill } from '@/features/people/staff/records/StatePill';
import type { PaperRowProps } from './PaperRow.types';

/** One paper: what it is, how long it runs, and what can be done with it. */
export function PaperRow({ personId, paper, isReplaced = false, onTask }: PaperRowProps) {
  const name = paperName(paper);
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-rule py-3">
      <div className="flex min-w-0 grow basis-full items-center gap-3 sm:basis-36">
        <IconTile name={kindIcon(paper.kind)} tone={isReplaced ? 'quiet' : 'soft'} />
        <div className="min-w-0">
          <p className="font-semibold wrap-anywhere">
            <bdi>{name}</bdi>
          </p>
          <p className="text-sm text-ink-2 wrap-anywhere">{detailText(paper)}</p>
        </div>
      </div>
      <div className="sm:min-w-32">
        {!isReplaced && <StatePill state={paper.state} text={stateText(paper)} />}
      </div>
      <div className="ms-auto flex flex-wrap items-center justify-end gap-1 sm:min-w-48">
        {paper.past_keep === true && !isReplaced && (
          <p className="me-1 text-xs text-ink-2">{t.hr.file.papers.pastKeep}</p>
        )}
        {paper.state === 'waiting' && (
          <Button
            size="sm"
            variant="secondary"
            aria-label={t.hr.file.papers.reviewOf.replace('{name}', name)}
            onClick={() => onTask({ do: 'accept', paper })}
          >
            {t.hr.file.papers.review}
          </Button>
        )}
        <OpenPaper personId={personId} paper={paper} look="icon" />
        <IconButton
          label={t.hr.file.papers.deleteOf.replace('{name}', name)}
          onClick={() => onTask({ do: 'delete', paper })}
        >
          <Icon name="trash" />
        </IconButton>
      </div>
    </li>
  );
}
