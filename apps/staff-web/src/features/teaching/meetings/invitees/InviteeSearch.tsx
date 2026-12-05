import type { MeetingInviteeOption } from '@ab/schedule';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Field, Input, Ltr, t } from '@ab/web-kit';
import { useDebounced } from '@/features/finance/pricing/use-debounced';
import { fromOption, hasInvitee, type PickedInvitee } from './invitee-list';
import { inviteeOptionsQuery } from './meeting-invites-api';

const L = t.meetingInvites;
const ROLES: Record<string, string | undefined> = t.activity.roles;

// The dialog body is the one scroller (docs/66 section 1): a few options, then a narrower search.
const SHOWN = 6;

interface Props {
  kind: MeetingInviteeOption['kind'];
  picked: readonly PickedInvitee[];
  onAdd: (item: PickedInvitee) => void;
  disabled?: boolean;
}


export function InviteeSearch({ kind, picked, onAdd, disabled }: Props) {
  const [search, setSearch] = useState('');
  const q = useDebounced(search.trim(), 250);
  const options = useQuery(inviteeOptionsQuery(q));
  const items = (options.data ?? []).filter((o) => o.kind === kind).slice(0, SHOWN);
  return (
    <div className="grid gap-2">
      <Field label={L.search}>
        {(p) => <Input {...p} type="search" autoComplete="off" value={search} onChange={(e) => setSearch(e.target.value)} />}
      </Field>
      {options.isFetching && <p className="text-xs text-ink-3">{t.common.loading}</p>}
      {options.isSuccess && items.length === 0 && <p className="text-sm text-ink-2">{L.noOptions}</p>}
      {items.length > 0 && (
        <ul className="grid divide-y divide-rule rounded-md border border-rule">
          {items.map((o) => {
            const item = fromOption(o);
            const added = hasInvitee(picked, item.key);
            return (
              <li key={item.key}>
                <button
                  type="button"
                  aria-pressed={added}
                  disabled={added || disabled}
                  onClick={() => onAdd(item)}
                  className="flex min-h-11 w-full items-center justify-between gap-3 px-3 text-start hover:bg-sunk disabled:opacity-60"
                >
                  <span className="font-semibold text-ink">{o.name}</span>
                  {o.kind === 'staff' ? (
                    <span className="text-xs text-ink-3">{ROLES[o.role] ?? o.role}</span>
                  ) : (
                    <Ltr className="text-xs text-ink-3">{o.code}</Ltr>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
