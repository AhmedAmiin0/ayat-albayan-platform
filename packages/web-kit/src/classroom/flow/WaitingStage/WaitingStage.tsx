import { Icon } from '@ab/web-kit/components/ui/display/icon';
import { VideoTile } from '@ab/web-kit/classroom/room/components/VideoTile';
import type { Props } from './WaitingStage.types';
import { stageWords } from './waiting-stage.helpers';

export function WaitingStage({ joining = false, me, attach, turn, note }: Props) {
  const { title, body } = stageWords(joining);
  return (
    <div className="relative flex min-h-0 flex-1 flex-col gap-2">
      <section
        aria-label={title}
        className="grid min-h-0 flex-1 animate-fade-in place-content-center justify-items-center gap-3 rounded-md border border-dashed border-rule-strong bg-sunk p-6 text-center"
      >
        <span
          aria-hidden="true"
          className="grid size-14 place-items-center rounded-full bg-lapis-wash text-lapis"
        >
          <Icon name="clock" className="size-6" />
        </span>
        <h2 role="status" className="text-lg font-bold">
          {title}
        </h2>
        {note}
        {body && <p className="text-sm text-ink-2">{body}</p>}
      </section>
      {me && (
        <ul className="min-h-0 sm:absolute sm:inset-s-4 sm:bottom-4 sm:w-64">
          <VideoTile
            tile={me}
            attach={attach}
            turn={turn}
            className="aspect-video min-h-0 shadow-pop max-sm:h-40"
          />
        </ul>
      )}
    </div>
  );
}
