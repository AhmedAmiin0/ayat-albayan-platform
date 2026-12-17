import { ChannelBubbleBody } from '@ab/web-kit/components/channel/edit/ChannelBubbleBody';
import { cn } from '@ab/web-kit/lib/utils';
import { BubbleMeta } from '@ab/web-kit/components/channel/bubble/BubbleMeta';
import { SenderLine } from '@ab/web-kit/components/channel/bubble/SenderLine';
import type { Props } from './BubbleCard.types';
import { SHAPE, FLASH, toneOf } from './bubble-card.helpers';
import { DeletedLine } from './DeletedLine';

export function BubbleCard({ message: m, followUp, tools, time }: Props) {
  const named = !m.mine && !followUp;
  return (
    <div className={cn(SHAPE, FLASH, toneOf(m))}>
      {named && <SenderLine name={m.sender_name} role={m.sender_role} />}
      {m.deleted ? <DeletedLine /> : <ChannelBubbleBody message={m} tools={tools} />}
      <BubbleMeta message={m} time={time} />
    </div>
  );
}
