export function defineAssociations({ Usuario, Curso, Leccion, Pregunta, Inscripcion, Progreso }) {
  Usuario.hasMany(Curso, {
    foreignKey: { name: 'instructorId', allowNull: false },
    as: 'cursos',
    onDelete: 'RESTRICT',
  });
  Curso.belongsTo(Usuario, { foreignKey: 'instructorId', as: 'instructor' });
  Curso.hasMany(Leccion, {
    foreignKey: { name: 'cursoId', allowNull: false },
    as: 'lecciones',
    onDelete: 'CASCADE',
  });
  Leccion.belongsTo(Curso, { foreignKey: 'cursoId', as: 'curso' });
  Leccion.hasMany(Pregunta, {
    foreignKey: { name: 'leccionId', allowNull: false },
    as: 'preguntas',
    onDelete: 'CASCADE',
  });
  Pregunta.belongsTo(Leccion, { foreignKey: 'leccionId', as: 'leccion' });
  Curso.hasMany(Inscripcion, {
    foreignKey: { name: 'cursoId', allowNull: false },
    as: 'inscripciones',
    onDelete: 'CASCADE',
  });
  Inscripcion.belongsTo(Curso, { foreignKey: 'cursoId', as: 'curso' });
  Usuario.hasMany(Inscripcion, {
    foreignKey: { name: 'estudianteId', allowNull: false },
    as: 'inscripciones',
    onDelete: 'CASCADE',
  });
  Inscripcion.belongsTo(Usuario, { foreignKey: 'estudianteId', as: 'estudiante' });
  Inscripcion.hasMany(Progreso, {
    foreignKey: { name: 'inscripcionId', allowNull: false },
    as: 'progresos',
    onDelete: 'CASCADE',
  });
  Progreso.belongsTo(Inscripcion, { foreignKey: 'inscripcionId', as: 'inscripcion' });
  Leccion.hasMany(Progreso, {
    foreignKey: { name: 'leccionId', allowNull: false },
    as: 'progresos',
    onDelete: 'CASCADE',
  });
  Progreso.belongsTo(Leccion, { foreignKey: 'leccionId', as: 'leccion' });
}
