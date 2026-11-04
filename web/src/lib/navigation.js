export const userHome = (user) => (user.rol === 'instructor' ? '/instructor' : '/estudiante');

export function loginDestination(user, from) {
  const allowed =
    ['/perfil', '/estudiante', '/instructor', '/mis-cursos'].includes(from) ||
    /^\/instructor\/cursos(?:\/(?:nuevo|[1-9]\d*(?:\/panel)?))?$/.test(from || '') ||
    /^\/cursos\/[1-9]\d*$/.test(from || '') ||
    /^\/aprender\/[1-9]\d*(?:\/[1-9]\d*)?$/.test(from || '');
  return allowed ? from : userHome(user);
}
