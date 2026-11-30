export interface LinkFamilyActionProps {
  leadId: string;
  phone: string;
  onDone: (message: string) => void;
}

export interface LinkFamilyActionState {
  /** Linking needs a familyless chat and the registration check the picker searches with. */
  linkable: boolean;
  linking: boolean;
  setLinking: (linking: boolean) => void;
  finish: (message: string) => void;
}
