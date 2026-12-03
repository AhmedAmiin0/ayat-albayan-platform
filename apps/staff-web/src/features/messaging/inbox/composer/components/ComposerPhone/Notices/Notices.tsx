import { t, cn } from '@ab/web-kit';
import type { NoticesProps } from './Notices.types';
import { useNotices } from './use-notices';

/** The notices as one short line; a tap shows them all (the closed window's notice comes first). */
export function Notices({ notes }: NoticesProps) {
  const { open, toggle } = useNotices();
  if (notes.length === 0) return null;
  return (
    <button
      type="button"
      aria-expanded={open}
      title={t.inbox.noticeMore}
      onClick={toggle}
      className={cn(
        'block w-full overflow-hidden px-1 text-start text-2xs text-ink-2',
        !open && 'max-h-[1.5em]',
      )}
    >
      {notes.map((note) => (
        <span key={note} className={cn('block leading-[1.5em]', !open && 'truncate')}>
          {note}
        </span>
      ))}
    </button>
  );
}
