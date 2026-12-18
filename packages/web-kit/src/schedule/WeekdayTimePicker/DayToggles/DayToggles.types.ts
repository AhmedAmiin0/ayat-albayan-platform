/** `act`: the viewer must do something (a refused tap); `quiet`: a fact (fewer days). */
export type StatusTone = 'act' | 'quiet';

export interface DayStatus {
  text: string;
  tone: StatusTone;
}

export interface DayTogglesProps {
  legend: string;
  /** The picked weekdays, 0 = Sunday. */
  value: readonly number[];
  /** The box of `weekday` was pressed; the caller decides (a refusal leaves `value` as it is). */
  onToggle: (weekday: number) => void;
  /** Always on and never unticked: a moved lesson's own day. */
  locked?: number | undefined;
  required?: boolean;
  /** What to pick, under the legend. */
  hint?: string | undefined;
  /** A refused tap's reason or a days note, announced in the mounted live region. */
  status?: DayStatus | null | undefined;
}

export interface DayBox {
  day: number;
  label: string;
  checked: boolean;
  disabled: boolean;
}
