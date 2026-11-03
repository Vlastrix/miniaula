CREATE TABLE usuarios (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  email VARCHAR(254) NOT NULL UNIQUE,
  "passwordHash" VARCHAR(255) NOT NULL,
  rol VARCHAR(20) NOT NULL CHECK (rol IN ('estudiante', 'instructor')),
  "sessionVersion" INTEGER NOT NULL DEFAULT 0,
  "creadoEn" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "actualizadoEn" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE cursos (
  id SERIAL PRIMARY KEY,
  titulo VARCHAR(160) NOT NULL,
  descripcion TEXT NOT NULL,
  categoria VARCHAR(60) NOT NULL,
  nivel VARCHAR(20) NOT NULL CHECK (nivel IN ('Inicial', 'Intermedio', 'Avanzado')),
  estado VARCHAR(20) NOT NULL DEFAULT 'borrador' CHECK (estado IN ('borrador', 'publicado', 'archivado')),
  "instructorId" INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  "creadoEn" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "actualizadoEn" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE lecciones (
  id SERIAL PRIMARY KEY,
  titulo VARCHAR(160) NOT NULL,
  tipo VARCHAR(20) NOT NULL CHECK (tipo IN ('contenido', 'cuestionario')),
  contenido TEXT NOT NULL DEFAULT '',
  "videoUrl" TEXT NOT NULL DEFAULT '',
  orden INTEGER NOT NULL,
  "notaMinima" INTEGER NOT NULL DEFAULT 70 CHECK ("notaMinima" BETWEEN 1 AND 100),
  "cursoId" INTEGER NOT NULL REFERENCES cursos(id) ON DELETE CASCADE,
  "creadoEn" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "actualizadoEn" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE ("cursoId", orden)
);
CREATE TABLE preguntas (
  id SERIAL PRIMARY KEY,
  enunciado TEXT NOT NULL,
  opciones JSONB NOT NULL,
  "indiceCorrecto" INTEGER NOT NULL CHECK ("indiceCorrecto" >= 0 AND "indiceCorrecto" < jsonb_array_length(opciones)),
  "leccionId" INTEGER NOT NULL REFERENCES lecciones(id) ON DELETE CASCADE,
  "creadoEn" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "actualizadoEn" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE inscripciones (
  id SERIAL PRIMARY KEY,
  "estudianteId" INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  "cursoId" INTEGER NOT NULL REFERENCES cursos(id) ON DELETE CASCADE,
  completado BOOLEAN NOT NULL DEFAULT FALSE,
  "fechaInscripcion" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "actualizadoEn" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE ("estudianteId", "cursoId")
);
CREATE TABLE progresos (
  id SERIAL PRIMARY KEY,
  "inscripcionId" INTEGER NOT NULL REFERENCES inscripciones(id) ON DELETE CASCADE,
  "leccionId" INTEGER NOT NULL REFERENCES lecciones(id) ON DELETE CASCADE,
  completada BOOLEAN NOT NULL DEFAULT FALSE,
  intentos INTEGER NOT NULL DEFAULT 0 CHECK (intentos BETWEEN 0 AND 3),
  "mejorNota" DOUBLE PRECISION CHECK ("mejorNota" BETWEEN 0 AND 100),
  "creadoEn" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "actualizadoEn" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE ("inscripcionId", "leccionId")
);
CREATE INDEX cursos_catalogo ON cursos (estado, categoria);
CREATE INDEX cursos_instructor ON cursos ("instructorId");
CREATE INDEX preguntas_leccion ON preguntas ("leccionId");
CREATE INDEX inscripciones_curso ON inscripciones ("cursoId");
