import { Link } from 'react-router';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { Button, ErrorBox } from '../UI';
import { useAuthForm } from '../../hooks/useAuthForm';

export default function AuthForm({ register, sessionError }) {
  const {
    email,
    setEmail,
    password,
    setPassword,
    visible,
    setVisible,
    clientError,
    setClientError,
    submit,
    demo,
    action,
  } = useAuthForm(register);
  return (
    <>
      <form onSubmit={submit} onChange={() => setClientError(null)} className="form-stack">
        {register && (
          <label>
            Nombre completo
            <input name="nombre" autoComplete="name" required maxLength={100} />
          </label>
        )}
        <label>
          Correo electrónico
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        <div>
          <label htmlFor="auth-password">Contraseña</label>
          <div className="password-field">
            <input
              id="auth-password"
              name="password"
              type={visible ? 'text' : 'password'}
              autoComplete={register ? 'new-password' : 'current-password'}
              required
              minLength={register ? 8 : 1}
              maxLength={72}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            <button
              type="button"
              onClick={() => setVisible(!visible)}
              aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            >
              {visible ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {register && <small className="muted">Entre 8 y 72 caracteres; máximo 72 bytes.</small>}
        </div>
        {register && (
          <fieldset className="role-selector">
            <legend>¿Cómo quieres usar MiniAula?</legend>
            <label>
              <input type="radio" name="rol" value="estudiante" defaultChecked /> Quiero aprender
            </label>
            <label>
              <input type="radio" name="rol" value="instructor" /> Quiero enseñar
            </label>
          </fieldset>
        )}
        <ErrorBox error={clientError || action.error || sessionError} />
        <Button type="submit" busy={action.busy}>
          {register ? 'Crear mi cuenta' : 'Iniciar sesión'}
          <ArrowRight size={18} />
        </Button>
      </form>
      <p className="auth-switch">
        {register ? '¿Ya tienes cuenta?' : '¿Primera vez por aquí?'}{' '}
        <Link to={register ? '/login' : '/registro'}>
          {register ? 'Inicia sesión' : 'Crea tu cuenta'}
        </Link>
      </p>
      {!register && (
        <aside className="demo-accounts">
          <p>Prueba MiniAula con un perfil de demostración:</p>
          <div>
            <button type="button" onClick={() => demo('estudiante')}>
              Usar estudiante de prueba
            </button>
            <button type="button" onClick={() => demo('instructor')}>
              Usar instructor de prueba
            </button>
          </div>
        </aside>
      )}
    </>
  );
}
