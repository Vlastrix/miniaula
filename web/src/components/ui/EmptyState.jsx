import { BookOpen } from 'lucide-react';

export default function EmptyState({ title, children }) {
  return (
    <section className="panel py-12 text-center" role="status">
      <BookOpen size={32} className="mx-auto mb-4 text-indigo-500" />
      <h2>{title}</h2>
      <p className="muted mt-3">{children}</p>
    </section>
  );
}
