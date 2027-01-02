import { STAFF_IMPORT_MAX } from '@ab/shared';
import { Checkbox, t } from '@ab/web-kit';
import {
  candidateKey,
  choicesOf,
  roleText,
  withMark,
} from '@/features/people/staff/records/candidates';
import { SameNameFile } from '@/features/people/staff/records/SameNameFile';
import type { ChoiceListProps } from './ChoiceList.types';

export function ChoiceList(props: ChoiceListProps) {
  const E = t.hr.existing;
  if (props.people.length === 0) return <p className="text-ink-2">{E.none}</p>;
  return (
    <div className="grid gap-2">
      {props.hasMore && (
        <p className="text-sm text-ink-2">{E.atOnce.replace('{n}', String(STAFF_IMPORT_MAX))}</p>
      )}
      {props.all && (
        <Checkbox
          label={E.all}
          hint={props.all.hasOthers ? E.allHint : undefined}
          checked={props.all.isAll}
          onCheckedChange={props.all.onToggle}
        />
      )}
      <ul className="grid gap-1 border-t border-rule pt-2">
        {choicesOf(props.people).map(({ person: one, mark }) => (
          <li key={candidateKey(one)}>
            <Checkbox
              label={one.name}
              hint={withMark(roleText(one), { mark })}
              checked={props.isChosen(one)}
              onCheckedChange={() => props.onToggle(candidateKey(one))}
            />
            <div className="ps-7.5 empty:hidden">
              <SameNameFile person={one} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
