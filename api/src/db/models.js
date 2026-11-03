import { Sequelize, DataTypes } from 'sequelize';
import { config } from '../config.js';

export const db = new Sequelize(config.databaseUrl, {
  dialect: 'postgres', logging: false,
  define: { timestamps: true, createdAt: 'creadoEn', updatedAt: 'actualizadoEn' },
});

const id = { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true };
export const Usuario = db.define('Usuario', {
  id, nombre: { type: DataTypes.STRING(100), allowNull: false },
  email: { type: DataTypes.STRING(254), allowNull: false, unique: true },
  passwordHash: { type: DataTypes.STRING, allowNull: false },
  rol: { type: DataTypes.ENUM('estudiante', 'instructor'), allowNull: false },
  sessionVersion: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
}, { tableName: 'usuarios' });

export const Curso = db.define('Curso', {
  id, titulo: { type: DataTypes.STRING(160), allowNull: false },
  descripcion: { type: DataTypes.TEXT, allowNull: false },
  categoria: { type: DataTypes.STRING(60), allowNull: false },
  nivel: { type: DataTypes.ENUM('Inicial', 'Intermedio', 'Avanzado'), allowNull: false },
  estado: { type: DataTypes.ENUM('borrador', 'publicado', 'archivado'), allowNull: false, defaultValue: 'borrador' },
}, { tableName: 'cursos' });

export const Leccion = db.define('Leccion', {
  id, titulo: { type: DataTypes.STRING(160), allowNull: false },
  tipo: { type: DataTypes.ENUM('contenido', 'cuestionario'), allowNull: false },
  contenido: { type: DataTypes.TEXT, allowNull: false, defaultValue: '' },
  videoUrl: { type: DataTypes.TEXT, allowNull: false, defaultValue: '' },
  orden: { type: DataTypes.INTEGER, allowNull: false },
  notaMinima: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 70 },
}, { tableName: 'lecciones', indexes: [{ unique: true, fields: ['cursoId', 'orden'] }] });

export const Pregunta = db.define('Pregunta', {
  id, enunciado: { type: DataTypes.TEXT, allowNull: false },
  opciones: { type: DataTypes.JSONB, allowNull: false },
  indiceCorrecto: { type: DataTypes.INTEGER, allowNull: false },
}, { tableName: 'preguntas' });

export const Inscripcion = db.define('Inscripcion', {
  id, completado: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
}, { tableName: 'inscripciones', createdAt: 'fechaInscripcion', indexes: [{ unique: true, fields: ['estudianteId', 'cursoId'] }] });

export const Progreso = db.define('Progreso', {
  id, completada: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  intentos: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  mejorNota: { type: DataTypes.FLOAT, allowNull: true },
}, { tableName: 'progresos', indexes: [{ unique: true, fields: ['inscripcionId', 'leccionId'] }] });

Usuario.hasMany(Curso, { foreignKey: { name: 'instructorId', allowNull: false }, as: 'cursos', onDelete: 'RESTRICT' });
Curso.belongsTo(Usuario, { foreignKey: 'instructorId', as: 'instructor' });
Curso.hasMany(Leccion, { foreignKey: { name: 'cursoId', allowNull: false }, as: 'lecciones', onDelete: 'CASCADE' });
Leccion.belongsTo(Curso, { foreignKey: 'cursoId', as: 'curso' });
Leccion.hasMany(Pregunta, { foreignKey: { name: 'leccionId', allowNull: false }, as: 'preguntas', onDelete: 'CASCADE' });
Pregunta.belongsTo(Leccion, { foreignKey: 'leccionId', as: 'leccion' });
Curso.hasMany(Inscripcion, { foreignKey: { name: 'cursoId', allowNull: false }, as: 'inscripciones', onDelete: 'CASCADE' });
Inscripcion.belongsTo(Curso, { foreignKey: 'cursoId', as: 'curso' });
Usuario.hasMany(Inscripcion, { foreignKey: { name: 'estudianteId', allowNull: false }, as: 'inscripciones', onDelete: 'CASCADE' });
Inscripcion.belongsTo(Usuario, { foreignKey: 'estudianteId', as: 'estudiante' });
Inscripcion.hasMany(Progreso, { foreignKey: { name: 'inscripcionId', allowNull: false }, as: 'progresos', onDelete: 'CASCADE' });
Progreso.belongsTo(Inscripcion, { foreignKey: 'inscripcionId', as: 'inscripcion' });
Leccion.hasMany(Progreso, { foreignKey: { name: 'leccionId', allowNull: false }, as: 'progresos', onDelete: 'CASCADE' });
Progreso.belongsTo(Leccion, { foreignKey: 'leccionId', as: 'leccion' });

export const publicUser = (user) => ({ id: user.id, nombre: user.nombre, email: user.email, rol: user.rol });
export const publicQuestion = (question) => ({ id: question.id, enunciado: question.enunciado, opciones: question.opciones });
