import { Button } from './Button';

export default function Pagination({ meta, onChange }) {
  if (!meta || meta.pages <= 1) return null;
  return (
    <nav aria-label="Paginación" className="mt-8 flex flex-wrap items-center justify-center gap-4">
      <Button
        className="btn-secondary"
        type="button"
        disabled={meta.page <= 1}
        onClick={() => onChange(meta.page - 1)}
      >
        Anterior
      </Button>
      <span aria-live="polite">
        Página {meta.page} de {meta.pages}
      </span>
      <Button
        className="btn-secondary"
        type="button"
        disabled={meta.page >= meta.pages}
        onClick={() => onChange(meta.page + 1)}
      >
        Siguiente
      </Button>
    </nav>
  );
}
