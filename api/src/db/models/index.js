import { db } from '../connection.js';
import { defineUsuario } from './usuario.model.js';
import { defineCurso } from './curso.model.js';
import { defineLeccion } from './leccion.model.js';
import { definePregunta } from './pregunta.model.js';
import { defineInscripcion } from './inscripcion.model.js';
import { defineProgreso } from './progreso.model.js';
import { defineAssociations } from './associations.js';

export const Usuario = defineUsuario(db);
export const Curso = defineCurso(db);
export const Leccion = defineLeccion(db);
export const Pregunta = definePregunta(db);
export const Inscripcion = defineInscripcion(db);
export const Progreso = defineProgreso(db);

defineAssociations({ Usuario, Curso, Leccion, Pregunta, Inscripcion, Progreso });
