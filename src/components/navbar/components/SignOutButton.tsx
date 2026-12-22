"use client";

import { showFailureNotification } from "../../notifications/notifications";
import { ActionIcon } from "@mantine/core";
import { IconLogout } from "@tabler/icons-react";

const SignOutButton = (): React.JSX.Element => {
  const signOut = async () => {
    const response = await fetch("/api/admin/session", { method: "POST" }).catch(() => null);
    if (!response?.ok) return showFailureNotification();
    window.location.assign("/");
  };

  return (
    <ActionIcon variant="subtle" onClick={signOut}>
      <IconLogout />
    </ActionIcon>
  );
};

export default SignOutButton;
