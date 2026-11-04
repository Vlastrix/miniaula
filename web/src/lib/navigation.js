export const userHome = (user) => (user.rol === 'instructor' ? '/instructor' : '/estudiante');

export function loginDestination(user, from) {
  return ['/perfil', '/estudiante', '/instructor'].includes(from) ? from : userHome(user);
}
