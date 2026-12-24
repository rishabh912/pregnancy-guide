/** A red box. With "live", screen readers read it out as soon as it appears. */
export default function Alert({ title, live = false, actions, children }) {
  return (
    <div className="alert" role={live ? 'alert' : undefined}>
      <h2>{title}</h2>
      {children}
      {actions && <div className="acts">{actions}</div>}
    </div>
  );
}
