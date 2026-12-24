export interface HourAxisProps {
  marks: number[];
  from: number;
  hour: number;
  label: (hour: number) => string;
}
