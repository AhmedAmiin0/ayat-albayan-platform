import { crmInboxTeamQuery, oldestMinutes } from '@ab/client-core';
import type { CrmInboxTeam } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { t, type FilterPill } from '@ab/mobile-kit';
import { crmCalls } from '@/inbox/leads/crm/crm-api';
import type { TeamNowProps } from './TeamNow.types';

const S = t.crm.inbox.screen;
const ALL = 'all';
const NONE = 'none';

/** The whole team, each person (open chats, a filled dot while online), then the unassigned. */
function pillsOf(team: CrmInboxTeam | undefined): FilterPill<string>[] {
  const people = (team?.people ?? []).map((p): FilterPill<string> => ({
    value: p.id,
    label: p.name,
    count: p.open_count,
    tone: p.online ? 'ok' : 'neutral',
    glyph: p.online ? 'fill' : 'hollow',
  }));
  const none: FilterPill<string> = {
    value: NONE,
    label: t.crm.inbox.tabs.unassigned,
    count: team?.unassigned,
    tone: 'act',
  };
  return [{ value: ALL, label: S.teamAll }, ...people, none];
}

/** The strip's title, then the oldest unanswered wait in minutes (server clock). */
const headingOf = (team: CrmInboxTeam | undefined): string => {
  const minutes = team ? oldestMinutes(team) : null;
  const title = t.crm.inbox.team.title;
  return minutes === null
    ? title
    : `${title} · ${t.crm.inbox.team.oldestUnanswered.replace('{minutes}', String(minutes))}`;
};

export function useTeamNow(p: TeamNowProps) {
  const team = useQuery(crmInboxTeamQuery(crmCalls)).data;
  const pick = (value: string) => {
    if (value === NONE) {
      p.onUnassigned();
      return;
    }
    p.onPerson(value === ALL ? undefined : value);
  };
  const value = p.unassigned ? NONE : (p.assignee ?? ALL);
  return { pills: pillsOf(team), value, pick, heading: headingOf(team) };
}
