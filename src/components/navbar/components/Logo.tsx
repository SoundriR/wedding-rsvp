const Logo = (): JSX.Element => {
  return (
    <span aria-label="Roberto e Sara" style={{ color: "var(--color-charcoal)", fontFamily: "var(--font-editorial)", fontSize: "1.35rem", whiteSpace: "nowrap" }}>
      Roberto <i style={{ color: "var(--color-sage)" }}>&amp;</i> Sara
    </span>
  );
};

export default Logo;
