import { Navigate, useLocation } from 'react-router';
import { useAuth } from '../hooks/useAuth';
import { LoadingState } from '../components/UI';
import AuthForm from '../components/auth/AuthForm';
import { loginDestination } from '../lib/navigation';

export default function Auth({ register = false }) {
  const { user, loading, error: sessionError } = useAuth();
  const location = useLocation();
  if (loading)
    return (
      <main id="contenido" className="page-wrap">
        <LoadingState />
      </main>
    );
  if (user && !sessionError)
    return <Navigate to={loginDestination(user, location.state?.from)} replace />;
  return (
    <main id="contenido" className="auth-layout page-wrap">
      <section className="auth-story">
        <p className="eyebrow">TU CURIOSIDAD TIENE UN LUGAR</p>
        <h1>Todo gran cambio empieza con un pequeño paso.</h1>
        <p>Aprende algo nuevo, ponlo en práctica y descubre hasta dónde puedes llegar.</p>
      </section>
      <section className="panel auth-panel" aria-labelledby="auth-title">
        <h2 id="auth-title">{register ? 'Crea tu cuenta' : 'Qué bueno verte'}</h2>
        <p className="muted mb-6">
          {register ? 'Dale espacio a tus ideas.' : 'Tu próximo paso te está esperando.'}
        </p>
        <AuthForm register={register} sessionError={sessionError} />
      </section>
    </main>
  );
}
