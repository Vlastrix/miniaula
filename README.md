# MiniAula

Proyecto final de Ingeniería Web 2: una plataforma de cursos cortos para instructores y estudiantes.

## Estado

La aplicación incluye Docker, PostgreSQL y React, registro, sesión y perfil, catálogo y gestión de cursos y lecciones, inscripción, aprendizaje secuencial, cuestionarios calificados en el servidor y panel del instructor. La sesión persiste al recargar y las rutas se protegen por sesión, rol, propiedad, inscripción y desbloqueo.

La [matriz de verificación](docs/VERIFICACION.md) relaciona los requisitos con su implementación y pruebas. La [guía de entrega](docs/ENTREGA.md) detalla la demostración y la defensa. **Falta grabar el video obligatorio, añadir aquí su enlace y comprobar su acceso**. El tag `v1.0.0` queda pendiente de la integración y revisión final de todos los entregables.

## Requisitos y tecnologías

El [enunciado del proyecto](<Proyecto final — Ingeniería Web 2 1.pdf>) define RF-01 a RF-16, RN-01 a RN-08 y los requisitos técnicos obligatorios.

- API REST en JavaScript con Express, PostgreSQL y Sequelize, dentro de `api/`.
- SPA en React con Vite y JavaScript, dentro de `web/`.
- Ejecución local con Docker Compose para API, frontend y base de datos.
- Autenticación y permisos, avance secuencial, cuestionarios calificados en servidor y panel del instructor.

## Ejecutar con Docker

Solo se necesita Docker con Compose. Desde la raíz:

```sh
docker compose up --build
```

- Aplicación: http://localhost:8080
- Estado de la API: http://localhost:3000/api/health
- Swagger: http://localhost:3000/api/docs

Compose levanta `db`, `api` y `web`. Espera a que PostgreSQL esté disponible, aplica las migraciones y carga el seed antes de iniciar la API. El frontend se compila con Vite y Nginx sirve la SPA y redirige `/api` a Express. Los puertos se publican únicamente en la interfaz local del equipo.

No hace falta crear `.env` para esta ejecución. En el primer arranque se generan una contraseña de PostgreSQL y una clave JWT aleatorias en el volumen local `local_secrets`; el contenedor de API las monta en modo de solo lectura. El volumen `postgres_data` conserva los datos. `docker compose down` detiene los servicios sin borrar esos volúmenes.

### Migraciones y seed

```sh
docker compose exec api npm run db:migrate -w api
docker compose exec api npm run db:seed -w api
```

Ambos comandos se pueden repetir. Las migraciones aplicadas quedan registradas en `__migrations`. El seed se ejecuta en una transacción y no duplica sus registros; no es un comando para restaurar datos editados manualmente.

El seed incluye dos instructores, tres estudiantes y tres cursos publicados, cada uno con cinco lecciones y un cuestionario de tres preguntas. También incluye inscripciones y progreso de ejemplo. Las contraseñas se almacenan con bcrypt.

| Rol        | Correo de demostración |
| ---------- | ---------------------- |
| Instructor | `ana@miniaula.test`    |
| Instructor | `diego@miniaula.test`  |
| Estudiante | `alex@miniaula.test`   |
| Estudiante | `sofia@miniaula.test`  |
| Estudiante | `mateo@miniaula.test`  |

Contraseña inicial compartida exclusivamente para estos usuarios de demostración: `MiniAula2026!`. Se puede iniciar sesión en `/login`; los botones de demostración completan las credenciales del estudiante Alex o de la instructora Ana, y el usuario confirma el acceso pulsando «Iniciar sesión».

## Registro, sesión y perfil

- `/registro`: crear una cuenta de estudiante o instructor.
- `/login`: iniciar sesión y volver a la ruta protegida solicitada, o al espacio correspondiente al rol.
- `/perfil`: consultar y editar nombre y correo; cambiar la contraseña exige la contraseña actual.
- `/estudiante` y `/instructor`: espacios iniciales protegidos por rol, con acceso al catálogo y a la gestión de cursos según la cuenta.

El cliente conserva el JWT y el perfil público en `localStorage`, valida la sesión con la API al recargar y sincroniza los cierres de sesión entre pestañas. Si no puede validar la sesión por un fallo de conexión, muestra un error con reintento antes de entregar la vista protegida. Un 401 de la sesión vigente la elimina; un 401 tardío de una sesión anterior no elimina una sesión nueva.

La API comprueba la firma HS256 del JWT, su emisor, expiración y la versión de sesión del usuario en PostgreSQL. El rol se obtiene del usuario almacenado en la base. Al cerrar sesión se invalidan todos sus JWT anteriores; al cambiar la contraseña también se invalidan y se entrega una sesión nueva. El rol no se puede editar desde el perfil.

Las contraseñas nuevas requieren al menos 8 caracteres y admiten como máximo 72 bytes UTF-8, conforme al límite de bcrypt. Login y registro tienen límites independientes de 30 peticiones por IP en 15 minutos y devuelven 429 al excederlos. La API valida cuerpos, parámetros y consultas y rechaza campos adicionales con 422.

| Método | Ruta API             | Acceso y resultado                                                   |
| ------ | -------------------- | -------------------------------------------------------------------- |
| `POST` | `/api/auth/register` | Público; crea usuario y devuelve sesión con 201.                     |
| `POST` | `/api/auth/login`    | Público; devuelve sesión con 200.                                    |
| `POST` | `/api/auth/logout`   | Autenticado; invalida sesiones anteriores y devuelve 204 sin cuerpo. |
| `GET`  | `/api/users/me`      | Autenticado; devuelve únicamente el perfil propio.                   |
| `PUT`  | `/api/users/me`      | Autenticado; actualiza el perfil propio y devuelve sesión vigente.   |

Swagger documenta los cuerpos, respuestas y autenticación de estas operaciones. Para probar rutas protegidas, obtener un JWT mediante registro o login y pegarlo en «Authorize».

## Cursos y lecciones de contenido

- `/catalogo`: catálogo público con búsqueda por título, categoría y paginación. Los filtros se conservan en la URL al recargar y cambiar de página.
- `/cursos/:id`: detalle de un curso publicado con temario ordenado; la API no entrega texto, videos ni preguntas de las lecciones.
- `/instructor/cursos`: cursos de la cuenta actual, incluidos borradores y archivados, con cantidades de lecciones e inscritos.
- `/instructor/cursos/nuevo`: creación de un curso en borrador.
- `/instructor/cursos/:id`: edición de metadatos, publicación, archivo, gestión de lecciones de contenido y cambio de orden.

Un curso solo se publica si tiene al menos una lección. Los borradores y archivados quedan fuera del catálogo y del detalle público. Eliminar un curso con inscritos devuelve 409 y exige archivarlo; el archivo conserva sus inscripciones. La última lección de un curso publicado tampoco puede eliminarse hasta pasar el curso a borrador.

Las lecciones admiten texto, enlace HTTP/HTTPS a video o ambos. Se agregan al final; al eliminarlas se recalculan posiciones consecutivas. Reordenar exige todos los IDs del curso una sola vez. Estas operaciones bloquean la fila del curso dentro de una transacción para evitar posiciones duplicadas ante cambios simultáneos. Los permisos se comprueban mediante middleware y nuevamente dentro de la transacción.

El editor permite elegir «Contenido» o «Cuestionario» al crear una lección. El tipo queda fijo; para cambiarlo se crea otra lección. Agregar un cuestionario exige que el curso no esté publicado, porque nace sin preguntas. La publicación comprueba que cada cuestionario tenga al menos una pregunta. El editor conserva la selección de lección al guardar cambios o preguntas.

| Método           | Ruta API                                 | Acceso y resultado                                                                            |
| ---------------- | ---------------------------------------- | --------------------------------------------------------------------------------------------- |
| `GET`            | `/api/cursos?q=&categoria=&page=&limit=` | Público; solo publicados, con `data` y `meta` (`total`, `page`, `limit`, `pages`).            |
| `GET`            | `/api/categorias`                        | Público; categorías de cursos publicados.                                                     |
| `GET`            | `/api/cursos/:id`                        | Público; detalle y temario sin contenido.                                                     |
| `GET`            | `/api/instructor/cursos`                 | Instructor; listado propio paginado.                                                          |
| `GET`            | `/api/instructor/cursos/:id`             | Instructor dueño; editor con contenido y banco de preguntas con su clave correcta.            |
| `POST`           | `/api/cursos`                            | Instructor; crea borrador con 201.                                                            |
| `PUT` / `DELETE` | `/api/cursos/:id`                        | Instructor dueño; actualiza con 200 o elimina con 204.                                        |
| `PATCH`          | `/api/cursos/:id/estado`                 | Instructor dueño; `borrador`, `publicado` o `archivado`.                                      |
| `POST`           | `/api/cursos/:id/lecciones`              | Instructor dueño; crea contenido o cuestionario con 201.                                      |
| `PUT` / `DELETE` | `/api/lecciones/:id`                     | Instructor dueño; actualiza con 200 o elimina con 204, respetando las evaluaciones iniciadas. |
| `PATCH`          | `/api/cursos/:id/lecciones/orden`        | Instructor dueño; recibe `{ leccionIds: [...] }`.                                             |

Los listados usan `page=1` y `limit=9` por defecto, con un máximo de 50 elementos por página. La búsqueda trata `%` y `_` como caracteres literales. Swagger incluye esquemas, parámetros, permisos y errores de estas operaciones.

## Inscripciones y aprendizaje

- Desde el detalle público, un estudiante puede inscribirse y continuar el curso. Un visitante vuelve al mismo detalle después de iniciar sesión o registrarse.
- `/mis-cursos`: lista paginada de las inscripciones del estudiante actual, con porcentaje, lecciones completadas y acceso para continuar o repasar.
- `/aprender/:courseId` y `/aprender/:courseId/:lessonId`: aula protegida con temario, progreso, texto y enlace a video de la lección seleccionada. Los enlaces bloqueados no entregan contenido; una URL directa también respeta el bloqueo.

Solo se admiten inscripciones en cursos publicados. Repetir una inscripción devuelve 409, incluso con peticiones simultáneas. El servidor obtiene al estudiante de la sesión y rechaza cualquier identidad, nota o progreso enviado por el cliente.

La primera lección queda desbloqueada al inscribirse. Las siguientes exigen completar todos los pasos anteriores; si un paso es un cuestionario, debe estar completado y tener una mejor nota igual o superior a su nota mínima. Marcar contenido como completado es idempotente y devuelve el nuevo progreso. Esta operación no permite aprobar cuestionarios.

El porcentaje se calcula con las lecciones actuales y se redondea hacia abajo: 1/3 = 33%, 2/3 = 66%, 3/3 = 100%. Un temario vacío devuelve 0% y no se considera terminado. Los estados se recalculan si el instructor agrega, elimina o reordena lecciones. El indicador `completado` almacenado se actualiza al completar una lección; las consultas calculan el estado vigente a partir del temario y los progresos, incluso si cambió el curso.

Archivar o devolver un curso a borrador cierra nuevas inscripciones y lo retira del catálogo. Sus estudiantes conservan acceso y avance mediante «Mis cursos». Las lecturas y escrituras del aula bloquean el curso antes de la inscripción para verificar el acceso sobre un orden consistente con los cambios del instructor.

Los listados y el progreso solo entregan temario, estados e información propia, sin contenido de lecciones ni respuestas correctas. `GET /lecciones/:id` entrega texto y video después de comprobar la inscripción y el desbloqueo; responde 403 sin contenido si falta cualquiera. En un cuestionario desbloqueado también entrega enunciados y opciones, sin `indiceCorrecto`.

| Método | Ruta API                               | Acceso y resultado                                                                             |
| ------ | -------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `POST` | `/api/cursos/:id/inscripcion`          | Estudiante; crea inscripción con 201 o rechaza duplicado con 409. Cuerpo vacío.                |
| `GET`  | `/api/inscripciones/mias?page=&limit=` | Estudiante; listado propio con `data` y `meta`.                                                |
| `GET`  | `/api/cursos/:id/progreso`             | Estudiante inscrito; temario, estados, notas propias, porcentaje y siguiente lección.          |
| `GET`  | `/api/lecciones/:id`                   | Estudiante inscrito; contenido de una lección desbloqueada o 403 sin contenido.                |
| `POST` | `/api/lecciones/:id/completar`         | Estudiante inscrito; completa contenido con 200 y devuelve progreso actualizado. Cuerpo vacío. |

Swagger documenta estos contratos y sus errores. Las rutas no aceptan consultar ni modificar el progreso de otro estudiante.

## Cuestionarios y calificación

El instructor dueño crea y edita preguntas desde el editor del curso, con entre 2 y 6 opciones distintas y una respuesta correcta. Puede definir una nota mínima entera de 1 a 100, con 70 por defecto. Cada cuestionario admite hasta 100 preguntas. Solo el editor autenticado del dueño y las respuestas de sus operaciones de gestión incluyen la clave correcta; estudiantes y visitantes nunca la reciben.

El estudiante responde todas las preguntas y envía únicamente `{ respuestas: [{ preguntaId, opcion }] }`, con índices desde cero. El servidor comprueba que sean exactamente las preguntas del cuestionario, una sola vez, y que cada opción exista. Datos inválidos devuelven 422 sin consumir un intento. No se aceptan notas, aprobación, identidad ni número de intentos del cliente.

La nota es el porcentaje de respuestas correctas, redondeado a dos decimales. Cada cuestionario permite como máximo tres intentos por inscripción, incluso con envíos simultáneos. Se conserva la mejor nota y una aprobación previa, aunque un intento posterior sea peor. El resultado distingue la nota y aprobación del intento actual de la mejor nota y del estado guardado; al aprobar se desbloquea el siguiente paso. Tras el tercer intento, el formulario queda deshabilitado y la API rechaza nuevos envíos con 409. Recargar conserva nota, intentos y progreso.

Para mantener válidas las evaluaciones guardadas, después del primer intento de cualquier estudiante se bloquean cambios en las preguntas, en la nota mínima y la eliminación del cuestionario con 409. El instructor todavía puede aclarar el título, texto y video. Para cambiar la evaluación debe crear otro cuestionario. Tampoco se puede eliminar la última pregunta de un cuestionario publicado: primero se devuelve el curso a borrador. Estas decisiones no requieren entidades ni migraciones nuevas.

| Método           | Ruta API                       | Acceso y resultado                                                                                                            |
| ---------------- | ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| `POST`           | `/api/lecciones/:id/preguntas` | Instructor dueño; crea pregunta con 201.                                                                                      |
| `PUT` / `DELETE` | `/api/preguntas/:id`           | Instructor dueño; edita con 200 o elimina con 204.                                                                            |
| `POST`           | `/api/lecciones/:id/intentos`  | Estudiante inscrito con lección desbloqueada; devuelve nota, aprobación del intento, mejor nota, intentos y progreso con 200. |

El cuerpo de creación y edición de cuestionarios usa `tipo: "cuestionario"` y `notaMinima`, además del título y las instrucciones opcionales. Las preguntas usan `enunciado`, `opciones` e `indiceCorrecto`. Swagger documenta todos los esquemas y errores.

## Panel del instructor

Desde «Mis cursos» o el editor se accede a `/instructor/cursos/:id/panel`. La API `GET /api/instructor/cursos/:id/resumen?page=1&limit=9` exige sesión, rol instructor y propiedad del curso, también para borradores y archivados.

- **Inscritos:** total de inscripciones del curso.
- **Progreso promedio:** lecciones completadas entre todas las combinaciones estudiante/lección del temario actual, multiplicado por 100 y redondeado a dos decimales al final. Sin estudiantes o lecciones, es cero. Un cuestionario cuenta como completado solo si está aprobado.
- **Nota promedio:** promedio de las mejores notas de cada cuestionario actual rendido por cada estudiante; incluye ceros y excluye evaluaciones sin intentos. Cada evaluación rendida tiene el mismo peso. Sin notas, devuelve `null` y la interfaz muestra «Sin notas».
- **Mayor detención:** primera lección pendiente de cada estudiante; se elige la que acumula más estudiantes. En empate se usa el orden del temario; con todos terminados devuelve `null`. Es un indicador del avance actual, sin medición de tiempo de permanencia.

El resumen añade completados por lección y una lista paginada de estudiantes con nombre, avance, nota promedio y estado. La paginación solo afecta esa lista; los indicadores siempre usan el curso completo. El porcentaje individual conserva el redondeo hacia abajo del aula. No expone correos, hashes, contenidos ni claves correctas.

## Variables de entorno

La plantilla [.env.example](.env.example) contiene ejemplos sin credenciales reales. Para desarrollar con Node localmente se puede copiar a `.env`, reemplazando los valores de ejemplo. Los secretos generados dentro de Docker no se escriben en el repositorio.

| Variable                              | Uso                                                                                                  |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `API_PORT`, `WEB_PORT`, `DB_PORT`     | Puertos publicados por Compose; por defecto 3000, 8080 y 5432.                                       |
| `PORT`                                | Puerto de la API al ejecutarla con Node localmente.                                                  |
| `DB_NAME`, `DB_USER`                  | Nombre y usuario de PostgreSQL.                                                                      |
| `DB_PASSWORD`, `JWT_SECRET`           | Valores opcionales para inicializar el volumen de secretos; cambiarlos no rota un volumen existente. |
| `DATABASE_URL`                        | Conexión de la API y migraciones cuando se ejecutan con Node localmente.                             |
| `DB_PASSWORD_FILE`, `JWT_SECRET_FILE` | Rutas que usa la API dentro de Docker para leer los secretos.                                        |
| `JWT_EXPIRES_IN`                      | Expiración de los JWT; por defecto `2h`.                                                             |
| `FRONTEND_ORIGIN`                     | Origen permitido por CORS; Compose lo ajusta a `WEB_PORT`.                                           |
| `VITE_API_URL`                        | URL base del cliente HTTP; en Docker se compila como `/api`.                                         |
| `VITE_PROXY_TARGET`                   | Destino del proxy de Vite en desarrollo.                                                             |
| `SEED_DEMO`                           | `true` carga los datos de demostración al iniciar la API.                                            |
| `TEST_DATABASE_URL`                   | Base exclusiva para pruebas; nunca usar la base de desarrollo o demostración.                        |

La URL del frontend se establece al compilar con Vite. Si se modifica, hay que reconstruir su imagen.

## Desarrollo y verificación

Para ejecutar las herramientas fuera de los contenedores se necesita Node 22.12 o superior. Usar `npm.cmd` en PowerShell si el equipo bloquea `npm.ps1`.

```sh
npm ci
npm run build
docker compose up -d db
npm test
```

`npm test` crea una base temporal con nombre aleatorio a partir del PostgreSQL de Compose y la elimina al terminar. Sus 76 pruebas cubren autenticación, permisos, contratos, seed y restricciones; cursos, lecciones, inscripción y progreso; gestión de preguntas, respuestas ocultas, calificación, tres intentos, mejor nota y panel del instructor. Incluyen solicitudes simultáneas, idempotencia, umbral exacto de aprobación, desbloqueo después de aprobar, promedios con datos conocidos y errores internos sin detalles privados. También verifican cada pareja método/ruta mínima del PDF, incluidos GET, PUT y DELETE de lecciones. No borra datos de demostración. Si se define `TEST_DATABASE_URL`, esa base debe ser exclusiva para pruebas.

Para las pruebas de navegador, con los tres servicios levantados:

```sh
npx playwright install chromium
npm run test:e2e
```

Las 50 pruebas cubren conexión, carga, error con reintento, ausencia de datos, navegación y ancho de 375 px; registro, sesión y perfil; catálogo, cursos, inscripción y aula; edición de preguntas, ciclo de reprobar y aprobar, conservación de mejor nota, agotamiento de intentos y actualización del panel después del aprendizaje real. Se puede elegir otra URL mediante `E2E_BASE_URL`.

Las pruebas de navegador crean cuentas e inscripciones de prueba y reutilizan cuentas de instructor y de evaluación entre casos con cursos independientes. Eliminan sus cursos sin inscritos; los que tienen inscritos se archivan, conservando los datos conforme a la regla de negocio. Un caso usa un curso del seed para verificar el bloqueo posterior al cuestionario, sin editar sus lecciones ni preguntas. Ejecutar la suite una vez sobre un arranque nuevo evita que registros acumulados de ejecuciones repetidas alcancen el límite de autenticación por IP; la suite mantiene los límites reales de la aplicación.

GitHub Actions ejecuta la compilación, Docker y ambas suites al abrir o actualizar un PR dirigido a `main`. Este flujo verifica el proyecto; la ejecución para la entrega sigue siendo Docker local.

Para desarrollo interactivo, configurar `.env` con una conexión local y credenciales válidas, mantener PostgreSQL levantado y ejecutar `npm run dev:api` y `npm run dev:web` en terminales separadas.

## Organización del código

Cada módulo reúne una responsabilidad y las páginas componen componentes con su lógica en hooks y servicios:

| Carpeta                                        | Responsabilidad                                                                                           |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `api/src/routes`, `controllers`, `services`    | Rutas HTTP, adaptación de peticiones y reglas de negocio.                                                 |
| `api/src/schemas`, `middleware`, `serializers` | Validación de entradas, controles de acceso y representación pública de datos.                            |
| `api/src/db/models`                            | Un modelo por entidad y registro central de asociaciones; la conexión está en `db/connection.js`.         |
| `api/src/db/seeds`                             | Datos de demostración usados por el seed reproducible.                                                    |
| `api/test`                                     | Suites de autenticación, cursos, aprendizaje, base de datos y contratos HTTP, con preparación compartida. |
| `web/src/routes`, `layouts`, `pages`           | Ruteo, estructura de navegación y composición de pantallas.                                               |
| `web/src/components`                           | Componentes de interfaz y formularios por dominio.                                                        |
| `web/src/hooks`, `context`                     | Estado, acciones, formularios y ciclo de vida de la sesión.                                               |
| `web/src/services`                             | Almacenamiento local de sesión, cliente HTTP y operaciones de API por dominio.                            |

`App.jsx` compone proveedores y rutas. `components/UI.jsx`, `services/api.js` y `api/src/db/models.js` reúnen exportaciones relacionadas para mantener estables sus puntos de entrada; no contienen reglas de negocio.

El formato compartido usa Prettier con una versión fijada en las dependencias de desarrollo:

```sh
npm run format
npm run format:check
```

El primer comando aplica el formato y el segundo lo verifica, también en GitHub Actions antes de compilar. Se excluyen archivos privados, respaldos, dependencias y resultados generados. Estas herramientas son para desarrollo; la aplicación se sigue ejecutando únicamente con Docker.

## Modelo y alcance

Se mantienen las seis entidades del enunciado: Usuario, Curso, Leccion, Pregunta, Inscripcion y Progreso. Las claves foráneas y las restricciones únicas impiden repetir inscripciones, progreso u orden de lecciones. La base restringe los intentos a 0–3 y las notas a 0–100. Estas restricciones complementan las validaciones y los permisos HTTP de cada flujo.

Se añade `sessionVersion` a Usuario para invalidar los JWT anteriores al cerrar sesión o cambiar la contraseña. La edición del perfil usa una transacción y bloqueo de fila para conservar esa versión ante peticiones concurrentes. Los campos `actualizadoEn` permiten registrar cambios; no se añaden entidades nuevas.

`GET /api/health` consulta PostgreSQL y responde 200 si está disponible o 503 si falla. La API expone autenticación, perfil, catálogo, gestión de cursos y lecciones, inscripción, progreso, cuestionarios y resumen del instructor. No hay listados públicos de usuarios ni entrega pública del contenido de lecciones o de respuestas correctas. Swagger documenta las operaciones implementadas; su versión `1.0.0-rc.1` identifica el contrato candidato y no crea un tag de Git.

La implementación y su evidencia para RF-01 a RF-16, RN-01 a RN-08, RT-B01 a RT-B12 y RT-F01 a RT-F09 están desglosadas en [docs/VERIFICACION.md](docs/VERIFICACION.md). Esa matriz permite repetir la revisión en el `main` final; una suite aprobada no sustituye los entregables ni la defensa.

## Integración por PRs

1. Estructura ejecutable, base de datos, migraciones y Docker.
2. Registro, sesión y perfil en API y React.
3. Refactor de organización, legibilidad y formato compartido.
4. Catálogo, creación, edición y publicación de cursos con lecciones de contenido.
5. Inscripción, contenido desbloqueado y avance secuencial.
6. Cuestionarios, intentos limitados y calificación.
7. Panel del instructor, verificación integral y preparación de entrega.

Cada etapa debe funcionar con lo integrado hasta ese momento y presentar evidencia de las comprobaciones aplicables. El tag `v1.0.0` se creará al cerrar y verificar la entrega completa.

## Colaboración

Consultar [CONTRIBUTING.md](CONTRIBUTING.md). Ambos integrantes trabajan en backend y frontend, abren sus propios PRs y revisan los del compañero.

## Vídeo en YouTube

**Enlace**: https://youtu.be/C9ji55dRplA

