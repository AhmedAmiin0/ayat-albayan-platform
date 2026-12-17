import { liveRoomText } from '@ab/client-core';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { LivePresence } from '@ab/web-kit/portal/lessons/room/LivePresence';
import type { Props } from './Live.types';

export function Live({ live }: Props) {
  const text = liveRoomText(live, t.portal.app.live);
  return (
    <div className="grid gap-2">
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-ok-soft px-2.5 py-0.5 font-semibold text-ok">
          <span aria-hidden="true" className="size-2 animate-pulse rounded-full bg-ok" />
          {t.portal.now}
        </span>
        <span className="text-ink-2">{text.since}</span>
      </p>
      <LivePresence live={live} />
    </div>
  );
}
