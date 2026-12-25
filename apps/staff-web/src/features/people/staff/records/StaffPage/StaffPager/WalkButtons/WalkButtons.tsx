import { Button, t } from '@ab/web-kit';
import type { WalkButtonsProps } from './WalkButtons.types';

export function WalkButtons({ next, after, onWalk }: WalkButtonsProps) {
  const forward = next === null ? [] : [next];
  const ways = [
    { label: t.common.prevPage, disabled: after.length === 0, to: after.slice(0, -1) },
    { label: t.common.nextPage, disabled: next === null, to: [...after, ...forward] },
  ];
  return (
    <nav aria-label={t.hr.list.pager} className="flex gap-2">
      {ways.map(({ label, disabled, to }) => (
        <Button
          key={label}
          variant="secondary"
          size="sm"
          disabled={disabled}
          onClick={() => onWalk(to)}
        >
          {label}
        </Button>
      ))}
    </nav>
  );
}
