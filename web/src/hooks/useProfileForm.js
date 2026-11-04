import { useState } from 'react';
import { useAuth } from './useAuth';
import { useAction } from './useAction';
import { api } from '../services/api';
import { passwordError } from '../lib/validation';

export function useProfileForm() {
  const { user, acceptSession } = useAuth();
  const action = useAction();
  const [password, setPassword] = useState('');
  const [clientError, setClientError] = useState(null);

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const input = { nombre: fields.get('nombre').trim(), email: fields.get('email').trim() };
    const message = !input.nombre
      ? 'Ingresa tu nombre.'
      : password
        ? passwordError(password)
        : null;
    if (message) {
      setClientError({ message });
      return;
    }
    if (password)
      Object.assign(input, { password, currentPassword: fields.get('currentPassword') });
    const session = await action.run(() => api.profile(input), 'Tu perfil está actualizado.');
    if (session) {
      acceptSession(session);
      setPassword('');
      form.elements.currentPassword.value = '';
    }
  }

  return { user, action, password, setPassword, clientError, setClientError, submit };
}
