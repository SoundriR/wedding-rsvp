"use client";

import { Burger, Paper } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { useRef } from "react";
import classes from "../navbar.module.css";
import MenuItems from "./MenuItems";

const BurgerMenu = (): React.JSX.Element => {
  const [opened, { toggle, close }] = useDisclosure(false);
  const trigger = useRef<HTMLButtonElement>(null);

  return (
    <div
      className={classes.mobileNavigation}
      onKeyDown={(event) => {
        if (event.key === "Escape" && opened) {
          close();
          trigger.current?.focus();
        }
      }}
    >
      <Burger
        ref={trigger}
        opened={opened}
        onClick={toggle}
        className={classes.burger}
        size="sm"
        aria-label={opened ? "Chiudi il menu" : "Apri il menu"}
        aria-expanded={opened}
        aria-controls="mobile-navigation"
      />
      <Paper id="mobile-navigation" className={classes.dropdown} radius={0} hidden={!opened}>
        {opened && <MenuItems onClick={close} />}
      </Paper>
    </div>
  );
};

export default BurgerMenu;
