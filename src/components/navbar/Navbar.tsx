"use client";
import { usePathname } from "next/navigation";
import { Anchor, Group } from "@mantine/core";
import BurgerMenu from "./components/BurgerMenu";
import Logo from "./components/Logo";
import MenuItems from "./components/MenuItems";
import classes from "./navbar.module.css";

const Navbar = (): React.JSX.Element => {
  const path = usePathname();
  const management = path === "/guestList";
  const personal = path?.startsWith("/invite/");
  return (
    <nav className={classes.root} aria-label="Navigazione principale">
      <div className={classes.header}>
        <Anchor
          href={personal ? "#inizio" : "/"}
          className={classes.brand}
          underline="never"
        >
          <Logo />
        </Anchor>
        {management ? (
          <div id="guest-menu" />
        ) : (
          <>
            <Group gap="xs" className={classes.navbarLinks}>
              <MenuItems />
            </Group>
            <BurgerMenu />
          </>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
