export const publicUser = (user) => ({
  id: user.id,
  nombre: user.nombre,
  email: user.email,
  rol: user.rol,
});
export const publicQuestion = (question) => ({
  id: question.id,
  enunciado: question.enunciado,
  opciones: question.opciones,
});
