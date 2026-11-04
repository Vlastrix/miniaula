import { Link } from 'react-router';
import { useAuth } from '../../hooks/useAuth';
import { useAction } from '../../hooks/useAction';
import { userHome } from '../../lib/navigation';

export default function AccountNavigation() {
  const { user, logout } = useAuth();
  const action = useAction();
  return (
    <nav aria-label="Navegación principal" className="account-nav">
      <Link to="/catalogo">Catálogo</Link>
      {user ? (
        <>
          <Link to={userHome(user)}>Mi espacio</Link>
          <Link to={user.rol === 'instructor' ? '/instructor/cursos' : '/mis-cursos'}>
            Mis cursos
          </Link>
          <Link to="/perfil">Mi perfil</Link>
          <button type="button" disabled={action.busy} onClick={() => action.run(logout)}>
            Cerrar sesión
          </button>
        </>
      ) : (
        <>
          <Link to="/login">Iniciar sesión</Link>
          <Link to="/registro">Crear cuenta</Link>
        </>
      )}
    </nav>
  );
}
