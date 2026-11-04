import { LoaderCircle } from 'lucide-react';

export function Button({ busy, children, className = '', disabled, ...props }) {
  return (
    <button className={`btn ${className}`} disabled={busy || disabled} {...props}>
      {busy && <LoaderCircle size={17} className="animate-spin" />}
      {children}
    </button>
  );
}
