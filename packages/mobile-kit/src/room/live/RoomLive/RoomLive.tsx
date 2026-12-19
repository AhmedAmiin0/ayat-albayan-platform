import { View } from 'react-native';
import { t } from '../../../lib/i18n/i18n';
import { AppText, Notice } from '../../../ui';
import { space, type, useTheme } from '../../../theme';
import { BoardShareButton } from '../../board';
import { BooksButton } from '../../books';
import { MushafShareButton } from '../../mushaf';
import { ScreenShareButton, ShareAskBanner } from '../../screen-share';
import { VideoShareButton, VideoStage } from '../../video';
import { RoomControls } from '../RoomControls';
import type { RoomLiveProps } from './RoomLive.types';
import { RoomStage, shareButtons } from './RoomStage';

export function RoomLive(props: RoomLiveProps) {
  const { snap, controls, chatUnread, sheet, mushaf, books, video, board, screen } = props;
  const share = shareButtons({ board, canShareBooks: books.canShare });
  const { color } = useTheme();
  return (
    <View style={{ flex: 1 }}>
      {snap.status === 'reconnecting' ? (
        <AppText
          testID="room-reconnecting"
          accessibilityLiveRegion="polite"
          style={{
            textAlign: 'center',
            fontSize: type.size.sm,
            color: color.onBad,
            backgroundColor: color.badSolid,
            paddingVertical: 6,
          }}
        >
          {t.classroom.reconnecting}
        </AppText>
      ) : null}
      {controls.mutedByStaff ? (
        <View style={{ paddingHorizontal: 8, paddingBottom: 8 }}>
          <Notice message={`${t.classroom.mute.byStaff}\n${t.mobileRoom.mutedHint}`} />
        </View>
      ) : null}
      <ShareAskBanner grants={screen.grants} />
      {video?.open ? <VideoStage room={video} /> : null}
      <RoomStage {...props} />
      {share.books ? <BooksButton books={books} mushaf={mushaf} /> : null}
      {share.mushaf ? <MushafShareButton room={mushaf} /> : null}
      {video ? <VideoShareButton room={video} /> : null}
      <BoardShareButton phone={board} />
      <ScreenShareButton own={screen.own} />
      {props.ring ? (
        <View testID="room-ring" style={{ paddingHorizontal: space[4] }}>
          {props.ring}
        </View>
      ) : null}
      <RoomControls
        state={{ micOn: snap.micOn, camOn: snap.camOn, output: controls.output, chatUnread }}
        actions={controls}
      />
      {sheet}
    </View>
  );
}
