const labels = { borrador: 'Borrador', publicado: 'Publicado', archivado: 'Archivado' };

export default function StatusBadge({ status }) {
  return <span className={`status-badge status-${status}`}>{labels[status] || status}</span>;
}
