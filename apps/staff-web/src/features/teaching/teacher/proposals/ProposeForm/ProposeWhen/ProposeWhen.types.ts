export interface ProposeWhenProps {
  /** The teacher's today: no earlier date is offered. */
  today: string;
  date: string;
  setDate: (date: string) => void;
  time: string;
  setTime: (time: string) => void;
  dir: 'ltr' | 'rtl';
  times: string[];
}
