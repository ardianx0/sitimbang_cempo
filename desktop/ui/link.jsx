import { navigate } from "./navigation.mjs";
export default function Link({ href, onClick, children, ...rest }) {
  return (
    <a
      {...rest}
      href={href}
      onClick={(e) => {
        e.preventDefault();
        onClick?.(e);
        navigate(href);
      }}
    >
      {children}
    </a>
  );
}
