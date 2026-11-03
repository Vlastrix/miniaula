# MiniAula

Proyecto final de Ingeniería Web 2: una plataforma de cursos cortos para instructores y estudiantes.

## Estado

Base inicial del repositorio. La aplicación se incorporará por etapas mediante ramas, pull requests y revisión del compañero. Todavía no hay una versión ejecutable ni un tag de entrega en este repositorio.

## Requisitos y tecnologías

El [enunciado del proyecto](<Proyecto final — Ingeniería Web 2 1.pdf>) define RF-01 a RF-16, RN-01 a RN-08 y los requisitos técnicos obligatorios.

- API REST en JavaScript con Express, PostgreSQL y Sequelize, dentro de `api/`.
- SPA en React con Vite y JavaScript, dentro de `web/`.
- Ejecución local con Docker Compose para API, frontend y base de datos.
- Autenticación y permisos, avance secuencial, cuestionarios calificados en servidor y panel del instructor.

Los comandos de ejecución y los usuarios de demostración se documentarán al integrar los bloques correspondientes.

## Etapas de integración

1. Estructura ejecutable, base de datos, migraciones y Docker.
2. Registro, sesión y perfil en API y React.
3. Creación, edición y publicación de cursos.
4. Lecciones, inscripción y avance secuencial.
5. Cuestionarios, intentos limitados y calificación.
6. Panel del instructor, verificación integral y preparación de entrega.

Cada etapa debe funcionar con lo integrado hasta ese momento y presentar evidencia de las comprobaciones aplicables. El tag `v1.0.0` se creará al cerrar y verificar la entrega completa.

## Colaboración

Consultar [CONTRIBUTING.md](CONTRIBUTING.md). Ambos integrantes trabajan en backend y frontend, abren sus propios PRs y revisan los del compañero.
