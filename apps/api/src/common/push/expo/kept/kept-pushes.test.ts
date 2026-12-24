import { anyPushKindSchema, type AnyPushKind } from '@ab/catalog';
import { PUSH_KIND_PERMISSIONS, readerMayGet } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { expoMessages, pushText } from '@/common/push/expo/expo-push';

const PHONE = 'ExponentPushToken[invented]';

/** What one phone receives for `kind`; the slots stay visible, so a renamed slot shows too. */
const pushOf = (kind: AnyPushKind) => ({
  kind,
  permissions: PUSH_KIND_PERMISSIONS[kind],
  family: readerMayGet('family', kind),
  child: readerMayGet('child', kind),
  message: expoMessages({ tokens: [PHONE], text: pushText(kind, {}), data: { kind } }),
  ringPhone: expoMessages({
    tokens: [PHONE],
    text: pushText(kind, {}),
    data: { kind },
    ringTokens: [PHONE],
    callTokens: [PHONE],
  }),
});

// Installed apps read these messages: the text, the channel, the buttons and who gets each kind.
describe('the push notices (R-GND-01)', () => {
  it('keep the message, the permissions and the readers of every kind', async () => {
    const kept = anyPushKindSchema.options.map(pushOf);
    await expect(`${JSON.stringify(kept, null, 1)}\n`).toMatchFileSnapshot(
      './__snapshots__/pushes.json',
    );
  });
});
