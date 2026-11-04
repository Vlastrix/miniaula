import { LockKeyhole } from 'lucide-react';

export default function LockedLesson({ lesson }) {
  return (
    <section className="panel" aria-label="Lección bloqueada">
      <LockKeyhole size={32} className="mb-5 text-indigo-500" />
      <p className="eyebrow">UN PASO A LA VEZ</p>
      <h1 className="mt-4 text-2xl font-bold break-words">{lesson.titulo}</h1>
      <p className="muted mt-5">
        Esta lección está bloqueada. Completa los pasos anteriores y aprueba sus cuestionarios para
        continuar.
      </p>
    </section>
  );
}
