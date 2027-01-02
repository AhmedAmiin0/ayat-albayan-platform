export interface LeaveWrite<In, Out> {
  teacherId: string;
  send: (input: In) => Promise<Out>;
  onSaved: (saved: Out) => void;
}
