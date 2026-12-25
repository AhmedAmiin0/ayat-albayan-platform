import { counted } from '@ab/core';
import { Link } from '@tanstack/react-router';
import { Button, StickyBar, t } from '@ab/web-kit';
import { familyExample } from './save-bar.helpers';
import type { SaveBarProps } from './SaveBar.types';

export function SaveBar({ ready, busy, onSave }: SaveBarProps) {
  const W = t.hr.standIn.web;
  const example = familyExample(ready);
  const status = ready.length === 0 ? W.noneReady : counted(W.ready, ready.length);
  return (
    <StickyBar className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <div className="grid min-w-0 flex-1 basis-72 gap-0.5 text-sm">
        <p className="font-semibold">{status}</p>
        {example && <p className="text-ink-2">{example}</p>}
      </div>
      <div className="flex gap-2.5 max-sm:w-full [&>*]:max-sm:flex-1">
        <Button asChild variant="ghost">
          <Link to="/admin/leave-lessons">{W.later}</Link>
        </Button>
        <Button disabled={busy || ready.length === 0} onClick={onSave}>
          {W.save}
        </Button>
      </div>
    </StickyBar>
  );
}
