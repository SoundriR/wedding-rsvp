import { Container } from "@mantine/core";
import classes from "./footer.module.css";
import { links } from "../common";

const Footer = (): JSX.Element => {
  return (
    <Container className={classes.footer}>
      <nav className={classes.links} aria-label="Navigazione a piè di pagina">
        {links.map(({ label, link }) => <a key={label} href={link}>{label}</a>)}
      </nav>
    </Container>
  );
};

export default Footer;
