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

/** The kit HoldMenu in every state, each opened from a kit Button. */
export function HoldMenuShowcase() {
  const { color } = useTheme();
  const [open, setOpen] = useState<string | null>(null);
  return (
    <View style={{ gap: space[2], padding: space[4] }}>
      {CASES.map((c) => (
        <View key={c.key} style={{ direction: c.dir }}>
          <Button variant="secondary" label={c.key} onPress={() => setOpen(c.key)} />
          <HoldMenu
            open={open === c.key}
            onClose={() => setOpen(null)}
            label={I.reply.menu}
            testID={`showcase-${c.key}`}
            at={c.at}
            side={c.side}
            reactions={c.reactions ? <AppText>👍 ❤️ 😂</AppText> : undefined}
            preview={
              <AppText style={{ fontSize: type.size.sm, color: color.ink2 }}>{c.key}</AppText>
            }
          >
            <HoldMenuItem
              label={I.reply.action}
              icon={ReplyIcon}
              disabled={c.replyOff}
              onPress={() => setOpen(null)}
            />
            <HoldMenuItem label={I.copy.text} onPress={() => setOpen(null)} />
            <HoldMenuItem label={I.hide.action} tone="danger" onPress={() => setOpen(null)} />
          </HoldMenu>
        </View>
      ))}
    </View>
  );
}
