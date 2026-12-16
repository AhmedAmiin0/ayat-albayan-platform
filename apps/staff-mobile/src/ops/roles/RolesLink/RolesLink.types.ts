export interface RolesLinkState {
  /** roles.manage: the API refuses every roles call without it. */
  shown: boolean;
  open: () => void;
}
