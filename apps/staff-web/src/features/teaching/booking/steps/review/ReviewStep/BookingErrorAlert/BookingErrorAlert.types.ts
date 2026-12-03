export interface BookingErrorAlertProps {
  error: Error | null;
  past: boolean;
  backToInvoice: boolean;
  onPastSlot: () => void;
  onFixInvoice: () => void;
}
