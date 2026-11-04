import { userHome } from '../lib/navigation';
import { Link, Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../hooks/useAuth';
import { Button, ErrorBox, LoadingState } from './UI';

export default function ProtectedRoute({ role }) {
  const { user, loading, error, retry } = useAuth();
  const location = useLocation();
  if (loading)
    return (
      <main id="contenido" className="page-wrap">
        <LoadingState />
      </main>
    );
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  if (error)
    return (
      <main id="contenido" className="page-wrap">
        <ErrorBox error={error} />
        <Button type="button" onClick={retry}>
          Volver a intentar
        </Button>
      </main>
    );
  if (role && user.rol !== role)
    return (
      <main id="contenido" className="page-wrap">
        <h1 className="text-3xl font-bold">No tienes acceso a este espacio.</h1>
        <p className="my-4 text-slate-600">Este espacio corresponde a otro tipo de cuenta.</p>
        <Link className="text-indigo-600 font-semibold" to={userHome(user)}>
          Volver a mi espacio
        </Link>
      </main>
    );
  return <Outlet />;
}
