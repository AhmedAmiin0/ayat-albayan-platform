import { cn, Icon, t, toneClass } from '@ab/web-kit';

/** Two people as the question's sign, beside its first sentence. */
export function AskLead() {
  return (
    <span className="mt-1 flex items-center gap-3">
      <span className={cn('grid size-10 shrink-0 place-items-center rounded-full', toneClass.ok)}>
        <Icon name="users" />
      </span>
      <span>{t.genderRule.askLead}</span>
    </span>
  );
}
