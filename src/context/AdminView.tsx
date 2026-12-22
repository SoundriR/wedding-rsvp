"use client";

import { AdminContextType } from "@spiel-wedding/types/AdminContextType";
import { createContext, useEffect, useState } from "react";

export const AdminViewContext = createContext<AdminContextType | undefined>(undefined);

interface Props {
  children: React.ReactNode;
}

const AdminViewProvider = ({ children }: Props): React.JSX.Element => {
  const [isAdmin, setAdmin] = useState(false);
  const [isAdminViewEnabled, setIsAdminViewEnabled] = useState(false);
  const [lastViewedPhoto, setLastViewedPhoto] = useState<string>();

  const toggleIsAdminViewEnabled = (): void => {
    setIsAdminViewEnabled(!isAdminViewEnabled);
  };

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/admin/session", { cache: "no-store", signal: controller.signal })
      .then(response => response.json())
      .then(data => setAdmin(data.admin === true))
      .catch(() => setAdmin(false));
    return () => controller.abort();
  }, []);

  return (
    <AdminViewContext.Provider
      value={{
        isAdminViewEnabled,
        isAdmin,
        lastViewedPhoto,
        toggleIsAdminViewEnabled,
        setLastViewedPhoto,
      }}
    >
      {children}
    </AdminViewContext.Provider>
  );
};

export default AdminViewProvider;
