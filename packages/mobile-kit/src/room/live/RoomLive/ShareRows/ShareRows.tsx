import { ScrollView, View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { Button } from '../../../../ui';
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
  const { scroll, onArea, onContent, onRevealed, ...r } = useShareRows(props);
  return (
    <ScrollView
      testID="share-rows"
      ref={scroll}
      persistentScrollbar
      // The sheets opened here hold text fields: their buttons act while the keyboard is up.
      keyboardShouldPersistTaps="always"
      alwaysBounceVertical={false}
      onLayout={onArea}
      onContentSizeChange={onContent}
      style={r.box}
    >
      <View
        testID="share-top"
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap-reverse',
          justifyContent: 'flex-end',
          alignItems: 'flex-start',
        }}
      >
        <View testID="share-main" style={{ flexGrow: 1, flexShrink: 1, flexBasis: 'auto' }}>
          {r.share.books ? <BooksButton books={props.books} mushaf={props.mushaf} /> : null}
          {r.share.mushaf ? <MushafShareButton room={props.mushaf} /> : null}
        </View>
        {r.more ? (
          <View testID="share-toggle" style={r.moreBox}>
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
      <View testID="share-more" onLayout={onRevealed} style={{ display: r.extra }}>
        {props.video ? <VideoShareButton room={props.video} /> : null}
        <BoardShareButton phone={props.board} />
      </View>
      <View style={{ display: r.screen }}>
        <ScreenShareButton own={props.screen.own} />
      </View>
    </ScrollView>
  );
}
