import { Icon } from '@ab/web-kit/components/ui/display/icon';
import { IconButton } from '@ab/web-kit/components/ui/form/IconButton';
import type { Props } from './ReplyBar.types';
import { c, writer } from './reply-bar.helpers';

export function ReplyBar({ to, onCancel }: Props) {
  const words = to.body || c.kinds[to.kind];
  return (
    <div className="flex animate-fade-up items-center gap-2 rounded-md border border-rule bg-page py-1.5 ps-3 pe-1">
      <div className="grid min-w-0 flex-1 gap-0.5 border-s-[3px] border-lapis ps-2.5">
        <p className="text-xs font-bold text-lapis">
          {c.reply.replyingTo.replace('{name}', writer(to))}
        </p>
        <p className="truncate text-xs text-ink-2">{words}</p>
      </div>
      <IconButton label={c.reply.cancel} onClick={onCancel} className="ab-press rounded-full">
        <Icon name="x" />
      </IconButton>
    </div>
  );
}
