import type { ReactNode } from 'react';
import { BoardStage } from '../../board';
import { MushafStage } from '../../mushaf';
import { ParticipantGrid } from '../ParticipantGrid';
import type { RoomLiveProps } from './RoomLive.types';

type Stage = 'board' | 'mushaf' | 'grid';

/** The board the staff just opened wins the stage, then the shared page, else the videos. */
const ORDER: readonly [Stage, (p: RoomLiveProps) => boolean][] = [
  ['board', (p) => p.board.shown],
  ['mushaf', (p) => p.mushaf.open],
];

const STAGES: Readonly<Record<Stage, (p: RoomLiveProps) => ReactNode>> = {
  board: (p) => <BoardStage phone={p.board} />,
  mushaf: (p) => <MushafStage room={p.mushaf} />,
  grid: (p) => <ParticipantGrid tiles={p.snap.tiles} Video={p.Video} actions={p.controls} />,
};

export function stageOf(props: RoomLiveProps): ReactNode {
  const stage = ORDER.find(([, on]) => on(props))?.[0] ?? 'grid';
  return STAGES[stage](props);
}
