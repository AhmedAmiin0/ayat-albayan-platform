import { Icon } from '@ab/web-kit/components/ui/display/icon';
import { IconButton } from '@ab/web-kit/components/ui/form/IconButton';
import { Select } from '@ab/web-kit/components/ui/form/Select';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { MushafToolbarProps } from './MushafToolbar.types';
import { useMushafToolbar } from './use-mushaf-toolbar';

/** Page turns, the surah picker, where the page is, and the riwaya. */
export function MushafToolbar(props: MushafToolbarProps) {
  const bar = useMushafToolbar(props);
  return (
    <div
      role="toolbar"
      aria-label={t.mushaf.stage}
      className="flex flex-wrap items-center gap-2 text-sm text-ink-2"
    >
      {bar.canTurn && (
        <>
          <IconButton
            label={t.mushaf.prev}
            data-testid="mushaf-prev"
            disabled={bar.atFirst}
            className="border border-rule-strong sm:size-10"
            onClick={bar.prev}
          >
            <Icon name="chevron-right" />
          </IconButton>
          <Select
            aria-label={t.mushaf.surah}
            data-testid="mushaf-surah"
            value={bar.surah}
            className="w-auto min-w-36"
            onChange={(e) => bar.pickSurah(e.target.value)}
          >
            {bar.surahs.map((s) => (
              <option key={s.value} value={s.value}>
                {s.name}
              </option>
            ))}
          </Select>
        </>
      )}
      <span aria-live="polite">{bar.where}</span>
      {bar.canTurn && (
        <IconButton
          label={t.mushaf.next}
          data-testid="mushaf-next"
          disabled={bar.atLast}
          className="border border-rule-strong sm:size-10"
          onClick={bar.next}
        >
          <Icon name="chevron-left" />
        </IconButton>
      )}
      <span className="ms-auto text-xs text-ink-3">{t.mushaf.riwaya}</span>
    </div>
  );
}
