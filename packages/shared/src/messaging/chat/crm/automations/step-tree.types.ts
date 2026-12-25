/** The shape the tree helpers need of a step: its key, and a condition's two lists. */
export type StepNode =
  | { kind: 'condition'; key: string; yes: readonly StepNode[]; no: readonly StepNode[] }
  | { kind: 'wait' | 'send' | 'tag' | 'assign' | 'end'; key: string };

export interface WalkedStep {
  step: StepNode;
  level: number;
}

export interface TreeLimits {
  steps: number;
  levels: number;
}
