import { Button, t } from '@ab/web-kit';
import type { TagChipsProps } from './TagChips.types';

export function TagChips({ chips, removable, busy, onRemove }: TagChipsProps) {
  const CHIP =
    'inline-flex min-h-7 items-center gap-1 rounded-full ps-2.5 text-xs font-medium text-ink';
  return chips.length === 0 ? (
    <p className="text-xs text-ink-3">{t.crm.contacts.web.contact.noTags}</p>
  ) : (
    <ul className="flex flex-wrap gap-1.5">
      {chips.map((chip) => (
        <li key={chip.id} style={chip.style} className={CHIP}>
          {chip.name}
          {removable && (
            <Button
              variant="ghost"
              size="sm"
              aria-label={chip.removeLabel}
              disabled={busy}
              onClick={() => onRemove(chip.id)}
            >
              ×
            </Button>
          )}
        </li>
      ))}
    </ul>
  );
}
