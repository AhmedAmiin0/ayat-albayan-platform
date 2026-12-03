import { NuqtaGlyph, t } from '@ab/web-kit';
import type { CrmNoteProps } from './CrmNote.types';
import { SafetyLink } from './SafetyLink';

const s = t.templates.settings;
const warning =
  'flex items-start gap-2 rounded-md bg-danger-soft px-3 py-2.5 text-sm text-ink shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--cinnabar)_35%,transparent)]';

export function CrmNote({ done }: CrmNoteProps) {
  return done ? (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-3">
      <span>{s.crmMoved}</span>
      <SafetyLink />
    </p>
  ) : (
    <div className="grid justify-items-start gap-1.5">
      <p role="note" className={warning}>
        <NuqtaGlyph shape="struck" className="mt-1 text-danger" />
        <span>{s.crmWarning}</span>
      </p>
      <SafetyLink />
    </div>
  );
}
