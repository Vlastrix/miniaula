import { CheckCircle2, LoaderCircle, RefreshCw } from 'lucide-react';
import { api } from '../services/api';
import { useRemote } from '../hooks/useRemote';

export default function ServiceStatus() {
  const { data, loading, error, reload } = useRemote(api.health);
  if (loading)
    return (
      <p role="status" className="service-status">
        <LoaderCircle className="animate-spin" size={18} /> Conectando con MiniAula…
      </p>
    );
  if (error)
    return (
      <div role="alert" className="service-status service-error">
        <p>{error.message}</p>
        <button type="button" onClick={reload}>
          <RefreshCw size={16} /> Reintentar
        </button>
      </div>
    );
  if (!data)
    return (
      <p role="status" className="service-status">
        No hay información del servicio.
      </p>
    );
  return (
    <p role="status" className="service-status">
      <CheckCircle2 size={18} /> MiniAula está disponible
    </p>
  );
}
