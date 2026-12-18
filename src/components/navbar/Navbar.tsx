import { Anchor, Group } from "@mantine/core";
import { AdminViewToggle } from "../common";
import BurgerMenu from "./components/BurgerMenu";
import Logo from "./components/Logo";
import MenuItems from "./components/MenuItems";
import classes from "./navbar.module.css";

const Navbar = (): JSX.Element => {
  return (
    <nav className={classes.root} aria-label="Navigazione principale">
      <div className={classes.header}>
        <Anchor href="/" className={classes.brand} underline="never">
          <Logo />
        </Anchor>
        <Group gap="xs" className={classes.navbarLinks}>
          <MenuItems />
        </Group>
        <BurgerMenu />
      </div>
      <AdminViewToggle />
    </nav>
  );
};

export default Navbar;
