import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useAuth } from './useAuth';
import { useAction } from './useAction';
import { api } from '../services/api';
import { passwordError } from '../lib/validation';
import { loginDestination } from '../lib/navigation';

export function useAuthForm(register) {
  const { acceptSession } = useAuth();
  const action = useAction();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [clientError, setClientError] = useState(null);
  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const input = { email: email.trim(), password };
    if (register) {
      input.nombre = form.get('nombre').trim();
      input.rol = form.get('rol');
      const message = !input.nombre ? 'Ingresa tu nombre.' : passwordError(password);
      if (message) {
        setClientError({ message });
        return;
      }
    }
    const session = await action.run(() => (register ? api.register(input) : api.login(input)));
    if (session) {
      acceptSession(session);
      navigate(loginDestination(session.user, location.state?.from), { replace: true });
    }
  }

  function demo(rol) {
    setEmail(rol === 'instructor' ? 'ana@miniaula.test' : 'alex@miniaula.test');
    setPassword('MiniAula2026!');
    setClientError(null);
  }

  return {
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
  };
}
