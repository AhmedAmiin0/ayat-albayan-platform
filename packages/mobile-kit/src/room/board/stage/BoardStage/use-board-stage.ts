import { normalize } from '@ab/client-core/board';
import { useState } from 'react';
import { PanResponder, type GestureResponderEvent, type LayoutChangeEvent } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { fitBoard } from './board-paths';
import type { BoardBox, BoardStageProps } from './BoardStage.types';

const pointOf = (e: GestureResponderEvent, box: BoardBox): [number, number] =>
  normalize(
    { x: e.nativeEvent.locationX, y: e.nativeEvent.locationY },
    { left: 0, top: 0, ...box },
  );

/**
 * The finger draws while this viewer may: the points are 0–1 of the drawn 16:9 box, so the
 * stroke lands at the same spot on every phone and on the web canvas.
 */
function penResponder(props: BoardStageProps, box: BoardBox) {
  const { board } = props.phone;
  const may = () => board.canDraw && box.width > 0;
  const end = () => board.store.pen.end();
  return PanResponder.create({
    onStartShouldSetPanResponder: may,
    onMoveShouldSetPanResponder: may,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (e) => board.store.pen.begin(...pointOf(e, box)),
    onPanResponderMove: (e) => board.store.pen.extend(...pointOf(e, box)),
    onPanResponderRelease: end,
    onPanResponderTerminate: end,
  });
}

export function useBoardStage(props: BoardStageProps) {
  const [space, setSpace] = useState<BoardBox>({ width: 0, height: 0 });
  const box = fitBoard(space);
  return {
    box,
    strokes: props.phone.board.board.strokes,
    hint: props.phone.board.canDraw ? undefined : t.classroom.board.readOnly,
    handlers: penResponder(props, box).panHandlers,
    measure: (e: LayoutChangeEvent) => {
      const { width, height } = e.nativeEvent.layout;
      setSpace({ width, height });
    },
  };
}
