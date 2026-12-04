"use client";

import { MantineProvider, createTheme } from "@mantine/core";
import { ModalsProvider } from "@mantine/modals";
import { Notifications } from "@mantine/notifications";
import { displayEasterEggs } from "@spiel-wedding/components/easterEggs";
import { LazyMotion } from "framer-motion";
import { useEffect } from "react";
import AdminViewProvider from "../context/AdminView";

export function Providers({
  children,
}: {
  children: any;
}) {
  useEffect(() => {
    displayEasterEggs();
  }, []);

  const theme = createTheme({
    fontFamily: 'var(--font-interface), "Helvetica Neue", Arial, sans-serif',
    headings: {
      fontFamily: 'var(--font-editorial), "Iowan Old Style", Georgia, serif',
    },
    colors: {
      "sage-green": [
        "#f4f3ef",
        "#e5e8e1",
        "#d2d8ca",
        "#bdc6b2",
        "#aab59d",
        "#535c48",
        "#4b543f",
        "#424a39",
        "#394131",
        "#30372b",
      ],
    },
    breakpoints: {
      xs: "30em",
      sm: "48em",
      md: "64em",
      lg: "74em",
      xl: "90em",
    },
    primaryColor: "sage-green",
    defaultRadius: 2,
  });

  const loadFeatures = () => import("../util/framerFeature").then((res) => res.default);

  return (
    <MantineProvider defaultColorScheme="light" theme={theme}>
      <LazyMotion strict features={loadFeatures}>
        <ModalsProvider>
          <AdminViewProvider>{children}</AdminViewProvider>
        </ModalsProvider>
        <Notifications />
      </LazyMotion>
    </MantineProvider>
  );
}
