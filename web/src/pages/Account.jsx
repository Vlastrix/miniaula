import { Link } from 'react-router';
import { ArrowRight, GraduationCap, Presentation } from 'lucide-react';
import { PageHeading } from '../components/UI';
import { useAuth } from '../hooks/useAuth';

export default function Account() {
  const { user } = useAuth();
  const instructor = user.rol === 'instructor';
  const Icon = instructor ? Presentation : GraduationCap;
  return (
    <main id="contenido" className="page-wrap">
      <PageHeading
        eyebrow={instructor ? 'ESPACIO DEL INSTRUCTOR' : 'ESPACIO DEL ESTUDIANTE'}
        title={`Hola, ${user.nombre}`}
      >
        {instructor
          ? 'Comparte lo que sabes. Cada idea puede abrir un nuevo camino.'
          : 'Tu curiosidad te lleva más lejos. Sigue aprendiendo a tu ritmo.'}
      </PageHeading>
      <Link className="btn mb-7" to={instructor ? '/instructor/cursos' : '/catalogo'}>
        {instructor ? 'Gestionar mis cursos' : 'Explorar cursos'} <ArrowRight size={17} />
      </Link>
      {!instructor && (
        <Link className="btn btn-secondary ml-0 mb-7 sm:ml-4" to="/mis-cursos">
          Ver mi aprendizaje
        </Link>
      )}
      <section className="panel account-card">
        <Icon size={44} strokeWidth={1.4} />
        <div>
          <h2>Un espacio que empieza contigo</h2>
          <p className="muted my-3">
            Mantén tu nombre, correo y contraseña actualizados para continuar tu experiencia en
            MiniAula.
          </p>
          <Link
            to="/perfil"
            className="inline-flex items-center gap-2 font-semibold text-indigo-600"
          >
            Editar mi perfil <ArrowRight size={17} />
          </Link>
        </div>
      </section>
    </main>
  );
}
