import { Button } from './Button';
import { ErrorBox } from './ErrorBox';
import { LoadingState } from './LoadingState';

export default function RemoteState({ resource, children }) {
  if (resource.loading) return <LoadingState message="Cargando datos…" />;
  if (resource.error)
    return (
      <div className="space-y-4">
        <ErrorBox error={resource.error} />
        <Button type="button" onClick={resource.reload}>
          Reintentar
        </Button>
      </div>
    );
  if (!resource.data)
    return (
      <p role="status" className="muted">
        No hay datos disponibles.
      </p>
    );
  return children(resource.data);
}
