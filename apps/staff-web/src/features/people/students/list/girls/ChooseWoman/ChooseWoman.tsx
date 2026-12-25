import { Button, t } from '@ab/web-kit';
import { lessonsLeft } from '@/features/people/students/list/girls/girls';
import type { ChooseWomanProps } from './ChooseWoman.types';
import { ownClick } from './own-click';

/** The act in the teacher's place; on a phone the lessons left in her package stand beside it. */
export function ChooseWoman({ girl, onChoose }: ChooseWomanProps) {
  const left = lessonsLeft(girl.package_remaining);
  return (
    <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
      <Button
        type="button"
        variant="secondary"
        size="sm"
        aria-label={t.genderRule.chooseWomanFor.replace('{name}', girl.name)}
        onClick={ownClick(() => onChoose(girl))}
      >
        {t.genderRule.chooseWoman}
      </Button>
      {left && <span className="sm:hidden">{left}</span>}
    </span>
  );
}
