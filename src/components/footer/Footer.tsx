"use client";
import {usePathname} from "next/navigation";
import { Container } from "@mantine/core";
import classes from "./footer.module.css";
import { links } from "../common";

const Footer = (): React.JSX.Element => {
  const personal=usePathname()?.startsWith("/invite/");
  return (
    <Container className={classes.footer}>
      <nav className={classes.links} aria-label="Navigazione a piè di pagina">
        {links.map(({ label, link }) => <a key={label} href={personal?link?.slice(1):link}>{label}</a>)}
      </nav>
    </Container>
  );
};

export default Footer;
