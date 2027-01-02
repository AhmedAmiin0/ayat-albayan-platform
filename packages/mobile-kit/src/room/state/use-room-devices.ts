import type { CamMic } from '../model/mic';
import type { RoomClient, RoomPlatform, RoomSnapshot } from '../model/room-types';
import { useComeBack } from './absence';
import { useReportOnce } from './devices';
import { useRoomPreview } from './preview';
import { useRoomControls } from './use-room-controls';
import type { Wish } from './wish';

interface DevicesInput {
  client: RoomClient;
  platform: RoomPlatform;
  snap: RoomSnapshot;
  access: CamMic;
  wish: Wish;
  /** The step before joining is on the screen. */
  showing: boolean;
}

/** One's own devices, before joining and in the room, and the camera after an absence. */
export function useRoomDevices({ client, platform, snap, access, wish, showing }: DevicesInput) {
  const reportCam = useReportOnce(platform.reportCamOff);
  const preview = useRoomPreview({ platform, showing, access, wish, reportCam });
  const controls = useRoomControls({ client, platform, snap, access, wish, reportCam });
  useComeBack({
    asking: () => access.asking() || client.asking(),
    onBack: () => {
      preview.revive();
      controls.reviveCamera();
    },
  });
  return { preview, controls };
}
