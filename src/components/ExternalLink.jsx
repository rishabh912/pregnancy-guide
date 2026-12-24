export default function ExternalLink({ children, ...rest }) {
  return (
    <a target="_blank" rel="noopener" {...rest}>
      {children}
    </a>
  );
}
