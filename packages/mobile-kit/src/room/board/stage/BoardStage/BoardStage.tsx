import { StyleSheet, View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { shape, space, useTheme } from '../../../../theme';
import { BoardTools } from '../BoardTools';
import { BoardCanvas } from './BoardCanvas';
import type { BoardStageProps } from './BoardStage.types';
import { useBoardStage } from './use-board-stage';

const B = t.classroom.board;

/** The shared board in place of the videos: the strokes drawn here, the tools under it. */
export function BoardStage(props: BoardStageProps) {
  const { color } = useTheme();
  const stage = useBoardStage(props);
  return (
    <View testID="board-stage" style={{ flex: 1, gap: space[2], paddingHorizontal: space[3] }}>
      <View
        testID="board-space"
        onLayout={stage.measure}
        style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
      >
        <View
          testID="board-surface"
          accessible
          accessibilityRole="image"
          accessibilityLabel={B.title}
          accessibilityHint={stage.hint}
          {...stage.handlers}
          style={{
            width: stage.box.width,
            height: stage.box.height,
            borderRadius: shape.radius.md,
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: color.ruleStrong,
            overflow: 'hidden',
          }}
        >
          <BoardCanvas strokes={stage.strokes} />
        </View>
      </View>
      <BoardTools phone={props.phone} />
    </View>
  );
}
