import { Icon } from '@ab/web-kit/components/ui/display/icon';
import { ContextHeader } from '@ab/web-kit/classroom/flow/ContextHeader';
import type { ClosingFrameProps } from './ClosingFrame.types';

/** The full page that takes the room's place: an icon, then what happened and what to do. */
export function ClosingFrame({ icon, context, children }: ClosingFrameProps) {
  return (
    <main className="flex min-h-dvh flex-col bg-page">
      {context && <ContextHeader context={context} />}
      <div className="mx-auto grid w-full max-w-sm flex-1 animate-fade-up content-center justify-items-center gap-4 p-4 text-center">
        <span
          aria-hidden="true"
          className="grid size-18 place-items-center rounded-full bg-lapis-wash text-lapis"
        >
          <Icon name={icon} className="size-8" />
        </span>
        {children}
      </div>
    </main>
  );
}
