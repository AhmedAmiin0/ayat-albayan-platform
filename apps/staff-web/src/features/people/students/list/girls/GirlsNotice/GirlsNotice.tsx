import { Button, t, WarnLine } from '@ab/web-kit';
import type { GirlsNoticeProps } from './GirlsNotice.types';
import { useGirlsNotice } from './use-girls-notice';

/** One quiet line over the students' list (R-OPEN-02). */
export function GirlsNotice(props: GirlsNoticeProps) {
  const { waiting, isGone, isHidden, showThem } = useGirlsNotice(props);
  if (isHidden) return null;
  return (
    <div
      ref={props.place}
      tabIndex={-1}
      role="group"
      aria-label={t.genderRule.filter}
      className="outline-none"
    >
      {isGone && (
        <div className="mb-3">
          <WarnLine message={t.genderRule.filterGone} />
        </div>
      )}
      {waiting && (
        <div className="mb-3 flex flex-wrap items-center gap-x-2">
          <WarnLine message={waiting} />
          <Button type="button" variant="ghost" size="sm" onClick={showThem}>
            {t.genderRule.showThem}
          </Button>
        </div>
      )}
    </div>
  );
}
