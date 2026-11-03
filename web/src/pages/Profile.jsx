import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useAction } from '../hooks/useAction';
import { api } from '../services/api';
import { passwordError } from '../lib/validation';
import { Button, ErrorBox, PageHeading } from '../components/UI';

export default function Profile() {
  const { user, acceptSession } = useAuth();
  const action = useAction();
  const [password, setPassword] = useState('');
  const [clientError, setClientError] = useState(null);

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const input = { nombre: fields.get('nombre').trim(), email: fields.get('email').trim() };
    const message = !input.nombre ? 'Ingresa tu nombre.' : password ? passwordError(password) : null;
    if (message) { setClientError({ message }); return; }
    if (password) Object.assign(input, { password, currentPassword: fields.get('currentPassword') });
    const session = await action.run(() => api.profile(input), 'Tu perfil está actualizado.');
    if (session) {
      acceptSession(session);
      setPassword('');
      form.elements.currentPassword.value = '';
    }
  }

  return <main id="contenido" className="page-wrap">
    <PageHeading eyebrow="ESTE ES TU ESPACIO" title="Un poco sobre ti">Mantén tus datos al día y sigue tu camino.</PageHeading>
    <div className="profile-layout">
      <aside className="panel profile-card"><div className="avatar">{user.nombre.split(' ').map((part) => part[0]).slice(0, 2).join('')}</div>
        <h2>{user.nombre}</h2><span className="role-pill">{user.rol === 'instructor' ? 'Instructor' : 'Estudiante'}</span>
        <p className="muted mt-4">Cada día es una oportunidad para aprender algo nuevo.</p>
      </aside>
      <form className="panel form-stack" onSubmit={submit} onChange={() => setClientError(null)}>
        <h2>Información personal</h2>
        <label>Nombre completo<input name="nombre" defaultValue={user.nombre} required maxLength={100} autoComplete="name" /></label>
        <label>Correo electrónico<input name="email" defaultValue={user.email} type="email" required maxLength={254} autoComplete="email" /></label>
        <div className="form-divider"><ShieldCheck size={22} /><div><h3>Cambiar contraseña</h3><p className="muted">Completa estos campos solo si quieres actualizarla.</p></div></div>
        <label>Nueva contraseña<input name="password" type="password" minLength={8} maxLength={72} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} /></label>
        <label>Contraseña actual<input name="currentPassword" type="password" required={Boolean(password)} maxLength={72} autoComplete="current-password" /></label>
        <ErrorBox error={clientError || action.error} />
        <Button type="submit" busy={action.busy}>Guardar cambios</Button>
      </form>
    </div>
  </main>;
}
