import { Avatar, Button, t } from '@ab/web-kit';
import type { LeaderProps } from './Leader.types';

/** Who leads the department, or the way to choose somebody. */
export function Leader({ department, onChoose }: LeaderProps) {
  const G = t.hr.departments;
  const { leader, name } = department;
  if (leader !== null)
    return (
      <span className="flex items-center gap-2">
        <Avatar id={leader.id} name={leader.name} src={leader.avatar_url} size="sm" decorative />
        <span className="wrap-anywhere">{leader.name}</span>
      </span>
    );
  if (onChoose === null) return <span className="text-ink-2">{G.noLeader}</span>;
  return (
    <Button
      variant="secondary"
      size="sm"
      aria-label={G.pickLeaderOf.replace('{name}', name)}
      onClick={() => onChoose(department)}
    >
      {G.pickLeader}
    </Button>
  );
}
