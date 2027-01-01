import { Link } from '@tanstack/react-router';
import { Button, cn, StickyBar, t } from '@ab/web-kit';
import {
  acceptAllText,
  COVERS_THE_END,
  exampleRoom,
  familyExample,
  problemLines,
  readyText,
} from './save-bar.helpers';
import type { SaveBarProps } from './SaveBar.types';

export function SaveBar(props: SaveBarProps) {
  const W = t.hr.standIn.web;
  const example = familyExample([...props.ready, ...props.proposals]);
  return (
    <StickyBar className={cn('flex flex-wrap items-center gap-x-4 gap-y-2', COVERS_THE_END)}>
      <div className="grid min-w-0 flex-1 basis-72 gap-0.5 text-sm">
        {problemLines(props.summary).map((line) => (
          <p key={line} className="font-semibold text-danger">
            {line}
          </p>
        ))}
        <p className="font-semibold">{readyText(props)}</p>
        {example && <p className={cn('text-ink-2', exampleRoom(props.ready))}>{example}</p>}
      </div>
      <div className="flex flex-wrap gap-2.5 max-sm:w-full [&>*]:max-sm:flex-1">
        <Button asChild variant="ghost">
          <Link to="/admin/leave-lessons">{W.later}</Link>
        </Button>
        {props.proposals.length > 0 && (
          <Button variant="secondary" disabled={props.busy} onClick={props.onAcceptAll}>
            {acceptAllText(props.proposals)}
          </Button>
        )}
        <Button disabled={props.busy || props.ready.length === 0} onClick={props.onSave}>
          {W.save}
        </Button>
      </div>
    </StickyBar>
  );
}
