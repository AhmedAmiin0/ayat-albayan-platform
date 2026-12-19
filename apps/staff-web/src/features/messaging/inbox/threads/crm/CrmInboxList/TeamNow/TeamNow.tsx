import { Button, cn, t } from '@ab/web-kit';
import type { TeamNowProps } from './TeamNow.types';
import { useTeamNow } from './use-team-now';

/** The team strip: a person's chip filters the list by them; the queue chip opens unassigned. */
export function TeamNow(props: TeamNowProps) {
  const v = useTeamNow(props);
  return (
    <section
      aria-label={t.crm.inbox.team.title}
      className="grid gap-2 rounded-lg border border-rule bg-raised p-2.5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
        <span className="font-semibold text-ink">{t.crm.inbox.team.title}</span>
        {v.oldest && <span className="font-semibold text-act">{v.oldest}</span>}
      </div>
      <div className="flex flex-wrap gap-1.5">
        <Button size="sm" variant="secondary" aria-pressed={v.all} onClick={v.pickAll}>
          {t.crm.inbox.screen.teamAll}
        </Button>
        {v.people.map((p) => (
          <Button
            key={p.id}
            size="sm"
            variant="secondary"
            aria-pressed={p.on}
            onClick={() => v.pick(p.id)}
          >
            <span aria-hidden="true" className={cn('size-2 rounded-full', p.dot)} />
            <span className="sr-only">{p.presence}</span>
            {p.name}
            <span className="tabular-nums text-ink-3">{p.count}</span>
          </Button>
        ))}
        <Button size="sm" variant="secondary" onClick={props.onUnassigned}>
          {t.crm.inbox.tabs.unassigned}
          <span className="tabular-nums text-act">{v.unassigned}</span>
        </Button>
      </div>
    </section>
  );
}
