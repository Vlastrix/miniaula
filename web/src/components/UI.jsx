import { AlertCircle, LoaderCircle } from 'lucide-react';

export function Button({ busy, children, className = '', disabled, ...props }) {
  return <button className={`btn ${className}`} disabled={busy || disabled} {...props}>
    {busy && <LoaderCircle size={17} className="animate-spin" />}{children}
  </button>;
}

export function ErrorBox({ error }) {
  if (!error) return null;
  return <div className="error-box" role="alert"><AlertCircle size={19} /><div>
    <strong>{error.message}</strong>
    {error.details?.length > 0 && <ul>{error.details.map((detail, index) => <li key={index}>{detail.message}</li>)}</ul>}
  </div></div>;
}

export function LoadingState() {
  return <p role="status" className="service-status"><LoaderCircle size={20} className="animate-spin" /> Comprobando tu sesión…</p>;
}

export function PageHeading({ eyebrow, title, children }) {
  return <div className="page-heading"><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p>{children}</p></div>;
}
