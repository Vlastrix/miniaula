import { LoaderCircle } from 'lucide-react';

export function LoadingState({ message = 'Comprobando tu sesión…' }) {
  return (
    <p role="status" className="service-status">
      <LoaderCircle size={20} className="animate-spin" /> {message}
    </p>
  );
}
