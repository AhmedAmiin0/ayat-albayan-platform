import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { AppText, IconButton } from '../../../../ui';
import { space, type, useTheme } from '../../../../theme';
import { ClearIcon, CloseIcon, UndoIcon } from '../../../live/room-icons';
import type { BoardToolsProps } from './BoardTools.types';
import { PenPicker } from './PenPicker';
import { useBoardTools } from './use-board-tools';

/** Under the board: the pens for whoever may draw, undo, and the staff's clear and close. */
export function BoardTools(props: BoardToolsProps) {
  const { color } = useTheme();
  const tools = useBoardTools(props);
  return (
    <View
      testID="board-tools"
      accessibilityRole="toolbar"
      accessibilityLabel={t.classroom.board.tools}
      style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space[1] }}
    >
      {tools.canDraw ? (
        <PenPicker {...tools.picker} />
      ) : (
        <AppText
          accessibilityLiveRegion="polite"
          style={{ flex: 1, fontSize: type.size.sm, color: color.coverInk }}
        >
          {t.classroom.board.readOnly}
        </AppText>
      )}
      {tools.canDraw ? (
        <IconButton label={t.classroom.board.undo} testID="board-undo" onPress={tools.undo}>
          <UndoIcon color={color.coverInk} />
        </IconButton>
      ) : null}
      {tools.canManage ? (
        <IconButton label={t.classroom.board.clear} testID="board-clear" onPress={tools.clear}>
          <ClearIcon color={color.bad} />
        </IconButton>
      ) : null}
      {tools.canManage ? (
        <IconButton label={t.classroom.board.close} testID="board-close" onPress={tools.close}>
          <CloseIcon color={color.coverInk} />
        </IconButton>
      ) : null}
    </View>
  );
}
