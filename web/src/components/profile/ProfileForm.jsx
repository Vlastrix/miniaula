import { ShieldCheck } from 'lucide-react';
import { Button, ErrorBox } from '../UI';
import { useProfileForm } from '../../hooks/useProfileForm';

export default function ProfileForm() {
  const { user, action, password, setPassword, clientError, setClientError, submit } =
    useProfileForm();
  return (
    <form className="panel form-stack" onSubmit={submit} onChange={() => setClientError(null)}>
      <h2>Información personal</h2>
      <label>
        Nombre completo
        <input
          name="nombre"
          defaultValue={user.nombre}
          required
          maxLength={100}
          autoComplete="name"
        />
      </label>
      <label>
        Correo electrónico
        <input
          name="email"
          defaultValue={user.email}
          type="email"
          required
          maxLength={254}
          autoComplete="email"
        />
      </label>
      <div className="form-divider">
        <ShieldCheck size={22} />
        <div>
          <h3>Cambiar contraseña</h3>
          <p className="muted">Completa estos campos solo si quieres actualizarla.</p>
        </div>
      </div>
      <label>
        Nueva contraseña
        <input
          name="password"
          type="password"
          minLength={8}
          maxLength={72}
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </label>
      <label>
        Contraseña actual
        <input
          name="currentPassword"
          type="password"
          required={Boolean(password)}
          maxLength={72}
          autoComplete="current-password"
        />
      </label>
      <ErrorBox error={clientError || action.error} />
      <Button type="submit" busy={action.busy}>
        Guardar cambios
      </Button>
    </form>
  );
}
