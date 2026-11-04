import { LoaderCircle } from 'lucide-react';

export function LoadingState() {
  return (
    <p role="status" className="service-status">
      <LoaderCircle size={20} className="animate-spin" /> Comprobando tu sesión…
    </p>
  );
}
