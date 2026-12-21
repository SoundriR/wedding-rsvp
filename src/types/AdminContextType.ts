export type AdminContextType = {
  isAdminViewEnabled: boolean;
  isAdmin: boolean;
  lastViewedPhoto?: string;
  toggleIsAdminViewEnabled: () => void;
  setLastViewedPhoto: (photo: string) => void;
};
