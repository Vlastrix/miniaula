import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { Button, ErrorBox, LoadingState } from '../components/UI';
import { userHome } from '../components/ProtectedRoute';
import { useAuth } from '../hooks/useAuth';
import { useAction } from '../hooks/useAction';
import { api } from '../services/api';
import { passwordError } from '../lib/validation';

export default function Auth({ register = false }) {
  const { user, loading, error: sessionError, acceptSession } = useAuth();
  const action = useAction();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [clientError, setClientError] = useState(null);
  const destination = (current) => ['/perfil', '/estudiante', '/instructor'].includes(location.state?.from)
    ? location.state.from : userHome(current);
  if (loading) return <main id="contenido" className="page-wrap"><LoadingState /></main>;
  if (user && !sessionError) return <Navigate to={destination(user)} replace />;

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const input = { email: email.trim(), password };
    if (register) {
      input.nombre = form.get('nombre').trim();
      input.rol = form.get('rol');
      const message = !input.nombre ? 'Ingresa tu nombre.' : passwordError(password);
      if (message) { setClientError({ message }); return; }
    }
    const session = await action.run(() => register ? api.register(input) : api.login(input));
    if (session) {
      acceptSession(session);
      navigate(destination(session.user), { replace: true });
    }
  }

  function demo(rol) {
    setEmail(rol === 'instructor' ? 'ana@miniaula.test' : 'alex@miniaula.test');
    setPassword('MiniAula2026!');
    setClientError(null);
  }

  return <main id="contenido" className="auth-layout page-wrap">
    <section className="auth-story">
      <p className="eyebrow">TU CURIOSIDAD TIENE UN LUGAR</p>
      <h1>Todo gran cambio empieza con un pequeño paso.</h1>
      <p>Aprende algo nuevo, ponlo en práctica y descubre hasta dónde puedes llegar.</p>
    </section>
    <section className="panel auth-panel" aria-labelledby="auth-title">
      <h2 id="auth-title">{register ? 'Crea tu cuenta' : 'Qué bueno verte'}</h2>
      <p className="muted mb-6">{register ? 'Dale espacio a tus ideas.' : 'Tu próximo paso te está esperando.'}</p>
      <form onSubmit={submit} onChange={() => setClientError(null)} className="form-stack">
        {register && <label>Nombre completo<input name="nombre" autoComplete="name" required maxLength={100} /></label>}
        <label>Correo electrónico<input name="email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} /></label>
        <div><label htmlFor="auth-password">Contraseña</label><div className="password-field">
          <input id="auth-password" name="password" type={visible ? 'text' : 'password'} autoComplete={register ? 'new-password' : 'current-password'} required minLength={register ? 8 : 1} maxLength={72} value={password} onChange={(event) => setPassword(event.target.value)} />
          <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}>{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button>
        </div>{register && <small className="muted">Entre 8 y 72 caracteres; máximo 72 bytes.</small>}</div>
        {register && <fieldset className="role-selector"><legend>¿Cómo quieres usar MiniAula?</legend>
          <label><input type="radio" name="rol" value="estudiante" defaultChecked /> Quiero aprender</label>
          <label><input type="radio" name="rol" value="instructor" /> Quiero enseñar</label>
        </fieldset>}
        <ErrorBox error={clientError || action.error || sessionError} />
        <Button type="submit" busy={action.busy}>{register ? 'Crear mi cuenta' : 'Iniciar sesión'}<ArrowRight size={18} /></Button>
      </form>
      <p className="auth-switch">{register ? '¿Ya tienes cuenta?' : '¿Primera vez por aquí?'} <Link to={register ? '/login' : '/registro'}>{register ? 'Inicia sesión' : 'Crea tu cuenta'}</Link></p>
      {!register && <aside className="demo-accounts"><p>Prueba MiniAula con un perfil de demostración:</p><div>
        <button type="button" onClick={() => demo('estudiante')}>Usar estudiante de prueba</button>
        <button type="button" onClick={() => demo('instructor')}>Usar instructor de prueba</button>
      </div></aside>}
    </section>
  </main>;
}
