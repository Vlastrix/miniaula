# Verificación contra el PDF

Fuente: [Proyecto final — Ingeniería Web 2 1.pdf](<../Proyecto final — Ingeniería Web 2 1.pdf>), páginas 1 a 11. Esta matriz relaciona los requisitos con la implementación y sus comprobaciones. Debe contrastarse con el `main` final después de integrar las correcciones y antes del tag de entrega. La evidencia automatizada verifica comportamiento técnico; video, revisiones humanas y defensa se comprueban por separado.

Las rutas de API llevan el prefijo `/api`. Swagger en `/api/docs` incluye parámetros, cuerpos, respuestas, autenticación y errores. Los archivos de prueba están en [api/test](../api/test) y [tests/e2e](../tests/e2e).

## Requisitos funcionales

| Código | Implementación y comprobación                                                                                                                                            |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| RF-01  | Registro de ambos roles, validación y correo único; `auth.test.js`, `auth.spec.js`.                                                                                      |
| RF-02  | Login JWT, logout con revocación y persistencia; `auth.test.js`, `auth.spec.js`.                                                                                         |
| RF-03  | Perfil propio, actualización y cambio de contraseña; mismas suites de autenticación.                                                                                     |
| RF-04  | Catálogo publicado, búsqueda, categoría, `page` y `limit`; `courses.test.js`, `courses.spec.js`.                                                                         |
| RF-05  | Detalle público con temario sin contenido ni claves; mismas suites de cursos.                                                                                            |
| RF-06  | Crear borrador y editar el curso propio; mismas suites de cursos.                                                                                                        |
| RF-07  | Publicar con lecciones y preguntas, archivar y conservar inscritos; cursos y aprendizaje.                                                                                |
| RF-08  | CRUD de lecciones con texto/video y cuestionarios; cursos, cuestionarios y editor React.                                                                                 |
| RF-09  | Reordenamiento transaccional y posiciones únicas; `courses.test.js`, `courses.spec.js`.                                                                                  |
| RF-10  | Aula con inscripción, permiso y desbloqueo; `learning.test.js`, `learning.spec.js`.                                                                                      |
| RF-11  | Inscripción en publicado y duplicado 409, incluso concurrente; mismas suites de aprendizaje.                                                                             |
| RF-12  | Completar contenido de forma idempotente; aprendizaje API y React.                                                                                                       |
| RF-13  | «Mis cursos» paginado, progreso propio y continuación; aprendizaje API y React.                                                                                          |
| RF-14  | Preguntas del dueño, opciones y nota mínima; `quizzes.test.js`, `quizzes.spec.js`.                                                                                       |
| RF-15  | Calificación en servidor y resultados persistidos; mismas suites de cuestionarios.                                                                                       |
| RF-16  | `GET /instructor/cursos/:id/resumen` y `/instructor/cursos/:id/panel`; `summary.test.js`, `summary.spec.js`. Inscritos, promedios y mayor detención con datos conocidos. |

## Reglas de negocio

| Código | Evidencia y casos límite                                                                                                                                                         |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RN-01  | Aprendizaje exige completar los pasos anteriores y aprobar sus cuestionarios. Pruebas de 403 sin contenido, URL directa, reprobar/aprobar y desbloqueo posterior.                |
| RN-02  | Serializadores públicos sin `indiceCorrecto`; solo el dueño recibe claves para editar. El servidor verifica preguntas y opciones y calcula la nota; cuestionarios y aprendizaje. |
| RN-03  | Tres intentos como máximo, bloqueo concurrente, mejor nota y conservación de aprobación; cuestionarios API y React.                                                              |
| RN-04  | Restricción única estudiante/curso más transacción; respuestas 201/409 concurrentes; aprendizaje y `database.test.js`.                                                           |
| RN-05  | Borrador inicial, catálogo solo publicado y publicación exige al menos una lección; cursos. Cuestionarios vacíos impiden publicar.                                               |
| RN-06  | Curso con inscritos devuelve 409 al eliminar; archivo mantiene acceso/progreso; cursos y aprendizaje.                                                                            |
| RN-07  | Middlewares y comprobación del dueño dentro de transacciones; acceso ajeno rechazado en cursos, lecciones, preguntas y resumen.                                                  |
| RN-08  | El estudiante se toma del JWT; no hay parámetro para consultar notas ajenas. Aprendizaje y cuestionarios comprueban aislamiento entre estudiantes.                               |

## Requisitos técnicos de backend

| Código | Implementación y evidencia                                                                                                                                                                            |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RT-B01 | Express ES modules; `routes → controllers → services → modelos Sequelize`. Modelos, validaciones, serializadores y errores separados por responsabilidad.                                             |
| RT-B02 | bcrypt, JWT con expiración y emisor, sesión/rol; `sessionVersion` revoca sesiones. Pruebas de firma, claims inválidos, expiración y revocación.                                                       |
| RT-B03 | `courseOwner`, `questionOwner`, inscripción y desbloqueo antes del contenido. Permisos reafirmados dentro de transacciones.                                                                           |
| RT-B04 | Zod antes de controladores para body, params y query; objetos estrictos rechazan identidades/notas enviadas. Pruebas 422 por dominio.                                                                 |
| RT-B05 | `AppError` y `errorHandler`: `{ error: { code, message, details } }`. Pruebas de 400, 401, 403, 404, 409, 422 y 500; errores internos sin detalles privados. Operaciones válidas usan 200, 201 o 204. |
| RT-B06 | Helmet, CORS con origen configurado y rate limit de autenticación; respuestas públicas sin hashes/claves. `foundation.test.js`, `auth.test.js` y suites de permisos.                                  |
| RT-B07 | Variables de entorno, `.env.example`, `.gitignore` y secretos aleatorios en volumen local Docker. Nunca se necesita versionar `.env`.                                                                 |
| RT-B08 | Migración SQL registrada en `__migrations` y seed transaccional reproducible: 2 instructores, 3 estudiantes y 3 cursos publicados, 5 lecciones por curso y cuestionarios; `database.test.js`.         |
| RT-B09 | Consultas paginadas y filtros por query; pruebas de límites, páginas vacías y parámetros desconocidos. Resumen pagina estudiantes sin modificar indicadores.                                          |
| RT-B10 | OpenAPI y Swagger `/api/docs`; `foundation.test.js` exige las 25 parejas método/ruta mínimas del PDF y conserva GET, PUT y DELETE de lecciones, con seguridad y contratos.                            |
| RT-B11 | Dockerfile API, Compose API/web/db, volumen persistente PostgreSQL, migraciones/seed automáticos y health checks. Arranque nuevo y reinicio con conservación de datos.                                |
| RT-B12 | Morgan registra método, ruta, estado y tiempo; `api/src/app.js`.                                                                                                                                      |

## Requisitos técnicos de frontend

| Código | Implementación y evidencia                                                                                                                            |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| RT-F01 | React Router, rutas públicas/protegidas y rol; `AppRoutes.jsx`, `ProtectedRoute.jsx`; suites del navegador.                                           |
| RT-F02 | Context API y almacenamiento de sesión; recarga, sincronización de pestañas y logout probados en `auth.spec.js`.                                      |
| RT-F03 | Axios centralizado en `services/http.js`, token y tratamiento de 401. Operaciones de API por dominio; páginas/componentes sin llamadas HTTP directas. |
| RT-F04 | Hooks reutilizables de sesión, acciones, formularios, recursos remotos, aprendizaje y resumen; páginas centradas en composición.                      |
| RT-F05 | Validación de formularios y errores API visibles; autenticación, cursos, lecciones y preguntas en suites de navegador.                                |
| RT-F06 | Carga, error/reintento y vacío mediante `RemoteState` y componentes específicos; casos de catálogo, aprendizaje, editor y panel.                      |
| RT-F07 | Tailwind consistente y CSS por dominio; pruebas a 375 px sin desbordamiento en catálogo, editor, aula, cuestionarios y panel.                         |
| RT-F08 | URL desde `VITE_API_URL`, cliente HTTP compartido, sin host de API escrito en componentes. Docker compila con `/api`.                                 |
| RT-F09 | Dockerfile multi-etapa Node/Vite → Nginx, proxy `/api`, fallback SPA y recursos locales; compilación y navegador sobre Docker.                        |

## Modelo, buenas prácticas y entrega

| PDF           | Verificación                                                                                                                                                                 |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Páginas 1–3   | MiniAula, dos roles, requisitos funcionales y reglas anteriores.                                                                                                             |
| Páginas 3–5   | Monorepo y tecnologías permitidas, requisitos técnicos y estados de interfaz cubiertos por las matrices.                                                                     |
| Páginas 5–8   | Pantallas de referencia contrastadas por flujo: catálogo, aula, cuestionario, mis cursos, editor y panel. Interfaz adaptable con estados remotos.                            |
| Página 8      | Funciones por responsabilidad, controladores delgados, validación, permisos servidor, HTTP correcto, errores consistentes y secretos protegidos. Prettier compartido y CI.   |
| Páginas 8–10  | Seis entidades base y relaciones, ampliaciones justificadas en README; endpoints mínimos cubiertos en Swagger.                                                               |
| Páginas 10–11 | Trabajo de ambos en API y React, ramas, PRs propios y revisión del compañero; verificar evidencia real en GitHub. CI no sustituye revisión humana.                           |
| Páginas 10–11 | Docker local, README, API documentada y variables de ejemplo disponibles. Video de 5–8 minutos, enlace accesible, revisión final, tag y defensa pendientes de cierre humano. |

Ejecutar `npm run format:check`, `npm run build`, `npm test` y `npm run test:e2e` con Docker levantado. La suite actual contiene 76 casos de API/BD y 50 de navegador. GitHub Actions repite formato, compilación, instalación con base nueva y ambas suites por PR. Registrar el resultado de la revisión final sobre el commit que recibirá `v1.0.0`.

La documentación se combina por ruta y método: los dominios de cursos y aprendizaje comparten `/lecciones/{id}` y deben conservar sus operaciones sin reemplazarse entre sí. La prueba de mínimos evita que una ruta presente oculte métodos faltantes.
