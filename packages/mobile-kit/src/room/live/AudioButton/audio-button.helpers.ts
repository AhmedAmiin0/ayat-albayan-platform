import { t } from '../../../lib/i18n/i18n';
import { PhoneIcon, SpeakerIcon } from '../../../ui';
import { BluetoothIcon, HeadsetIcon } from '../room-icons';
import type { OutputLook, Shown } from './AudioButton.types';

export const C = t.mobileRoom.controls;

export const LOOK: Record<Shown, OutputLook> = {
  speaker: { label: C.speaker, Icon: SpeakerIcon },
  earpiece: { label: C.earpiece, Icon: PhoneIcon },
  headset: { label: C.headset, Icon: HeadsetIcon },
  bluetooth: { label: C.bluetooth, Icon: BluetoothIcon },
  // iOS routes by itself (and the button opens its route picker).
  system: { label: C.audio, Icon: SpeakerIcon },
};
