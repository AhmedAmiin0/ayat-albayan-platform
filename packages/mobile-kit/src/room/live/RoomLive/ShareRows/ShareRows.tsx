import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { Button } from '../../../../ui';
import { space } from '../../../../theme';
import { BoardShareButton } from '../../../board';
import { BooksButton } from '../../../books';
import { MushafShareButton } from '../../../mushaf';
import { ScreenShareButton } from '../../../screen-share';
import { VideoShareButton } from '../../../video';
import { MoreIcon } from '../../room-icons';
import type { ShareRowsProps } from './ShareRows.types';
import { useShareRows } from './use-share-rows';

/** The share rows over the round controls; folded behind «more» while something needs the room. */
export function ShareRows(props: ShareRowsProps) {
  const r = useShareRows(props);
  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
        <View style={{ flex: 1 }}>
          {r.share.books ? <BooksButton books={props.books} mushaf={props.mushaf} /> : null}
          {r.share.mushaf ? <MushafShareButton room={props.mushaf} /> : null}
        </View>
        {r.more ? (
          <View style={{ paddingEnd: space[3], paddingTop: space[2] }}>
            <Button
              label={t.common.more}
              variant="secondary"
              expanded={r.open}
              onPress={r.toggle}
              icon={(ink) => <MoreIcon color={ink} />}
            />
          </View>
        ) : null}
      </View>
      <View testID="share-more" style={{ display: r.extra }}>
        {props.video ? <VideoShareButton room={props.video} /> : null}
        <BoardShareButton phone={props.board} />
      </View>
      <View style={{ display: r.screen }}>
        <ScreenShareButton own={props.screen.own} />
      </View>
    </>
  );
}
