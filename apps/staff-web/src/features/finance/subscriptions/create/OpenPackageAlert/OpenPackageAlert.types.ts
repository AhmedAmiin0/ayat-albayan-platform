export interface OpenPackageAlertProps {
  /** The failed save's error. */
  error: unknown;
  /** What the form says for any other failure. */
  text: string;
  /** Opens the open package the save collided with (its id). */
  onOpen: (id: string) => void;
}
