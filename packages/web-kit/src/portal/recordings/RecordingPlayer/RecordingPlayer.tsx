import { QueryState } from '@ab/web-kit/components/ui/display/query-state';
import type { Props } from './RecordingPlayer.types';
import { useRecordingPlayer } from './use-recording-player';

/** Plays once its signed link is in. */
export function RecordingPlayer({ studentId, recording, code }: Props) {
  const { link, Player } = useRecordingPlayer({ studentId, recording });
  return (
    <QueryState query={link} rows={1}>
      {(d) => <Player id={recording.id} url={d.url} code={code} />}
    </QueryState>
  );
}
