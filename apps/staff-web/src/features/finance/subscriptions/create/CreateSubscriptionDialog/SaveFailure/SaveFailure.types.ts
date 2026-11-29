export interface SaveFailureProps {
  error: unknown;
  studentName: string | undefined;
  onStartFrom: (day: string) => void;
  onCancelUnpaid: (subscriptionId: string) => void;
}
