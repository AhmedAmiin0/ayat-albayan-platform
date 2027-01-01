import type { SettingMeta } from '@ab/settings';
import { t, useClock } from '@ab/web-kit';
import { changedLine } from './row-notes.helpers';

/** Shows an unsaved mark while dirty, and who changed it last when the server knows. */
export function RowNotes({ dirty, meta }: { dirty: boolean; meta?: SettingMeta | undefined }) {
  const clock = useClock();
  if (!dirty && !meta) return null;
  return (
    <p className="flex flex-wrap items-center gap-x-3 text-2xs text-ink-3">
      {dirty && <span className="font-semibold text-lapis">{t.config.dirty}</span>}
      {meta && <span>{changedLine(meta, clock)}</span>}
    </p>
  );
}
