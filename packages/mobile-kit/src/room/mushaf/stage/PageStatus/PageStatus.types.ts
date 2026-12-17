/** A page or font that could not be read: what to say, and the retry. */
export interface PageProblem {
  message: string;
  retry: () => void;
}

export interface PageStatusProps {
  problem: PageProblem | null;
}
