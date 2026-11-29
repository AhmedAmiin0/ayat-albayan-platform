import { useState } from 'react';
import { View } from 'react-native';
import { ReplyIcon } from '../../../chat-ui/icons/chat-glyphs';
import { t } from '../../../lib/i18n/i18n';
import { space, type, useTheme } from '../../../theme';
import { AppText } from '../../primitives/AppText';
import { Button } from '../../primitives/Button';
import { HoldMenu } from './HoldMenu';
import type { HoldSide } from './HoldMenu.types';
import { HoldMenuItem } from './HoldMenuItem';

interface Case {
  key: string;
  dir: 'rtl' | 'ltr';
  side: HoldSide;
  at: number | null;
  reactions: boolean;
  replyOff: boolean;
}

const I = t.inbox;

/** Each state; dark mode and Reduce Motion follow the device settings, every row is 44 px. */
const CASES: Case[] = [
  { key: 'incoming', dir: 'rtl', side: 'start', at: 320, reactions: true, replyOff: false },
  { key: 'ours', dir: 'rtl', side: 'end', at: 320, reactions: true, replyOff: false },
  { key: 'low', dir: 'rtl', side: 'start', at: 760, reactions: true, replyOff: false },
  { key: 'reader', dir: 'rtl', side: 'start', at: null, reactions: false, replyOff: true },
  { key: 'ltr', dir: 'ltr', side: 'start', at: 320, reactions: true, replyOff: false },
];

const SHUT: Case = {
  ...{ key: '', dir: 'rtl', side: 'start' },
  ...{ at: null, reactions: false, replyOff: false },
};

/** The kit HoldMenu in every state: one menu, its case picked by the kit Button that opens it. */
export function HoldMenuShowcase() {
  const { color } = useTheme();
  const [open, setOpen] = useState<Case | null>(null);
  const shown = open ?? SHUT;
  const close = () => setOpen(null);
  return (
    <View style={{ gap: space[2], padding: space[4], direction: shown.dir }}>
      {CASES.map((c) => (
        <Button key={c.key} variant="secondary" label={c.key} onPress={() => setOpen(c)} />
      ))}
      <HoldMenu
        open={open !== null}
        onClose={close}
        label={I.reply.menu}
        testID={`showcase-${shown.key}`}
        at={shown.at}
        side={shown.side}
        reactions={shown.reactions ? <AppText>👍 ❤️ 😂</AppText> : undefined}
        preview={
          <AppText style={{ fontSize: type.size.sm, color: color.ink2 }}>{shown.key}</AppText>
        }
      >
        <HoldMenuItem
          label={I.reply.action}
          icon={ReplyIcon}
          disabled={shown.replyOff}
          onPress={close}
        />
        <HoldMenuItem label={I.copy.text} onPress={close} />
        <HoldMenuItem label={I.hide.action} tone="danger" onPress={close} />
      </HoldMenu>
    </View>
  );
}
