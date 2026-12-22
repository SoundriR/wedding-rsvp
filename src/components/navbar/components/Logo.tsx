import { weddingContent } from "@spiel-wedding/config/wedding-content";
import classes from "../navbar.module.css";

const Logo = (): React.JSX.Element => {
  const { names } = weddingContent.couple;
  return <span aria-label={names.join(" e ")}>{names[0]} <i className={classes.ampersand}>&amp;</i> {names[1]}</span>;
};

export default Logo;
