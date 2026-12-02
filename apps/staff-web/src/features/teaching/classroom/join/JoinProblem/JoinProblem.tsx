import { FormAlert } from '@ab/web-kit';
import { useJoinProblem } from './use-join-problem';
import type { JoinProblemProps } from './JoinProblem.types';

export function JoinProblem({ error, problem }: JoinProblemProps) {
  const text = useJoinProblem(error, problem);
  return <FormAlert>{text}</FormAlert>;
}
