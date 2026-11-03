# MiniAula

Proyecto final de Ingeniería Web 2: una plataforma de cursos cortos para instructores y estudiantes.

## Estado

Primera etapa ejecutable: API de estado, esquema de PostgreSQL, migraciones, datos de demostración y una pantalla React conectada mediante Docker. La autenticación, los cursos y los demás flujos se incorporarán en las siguientes etapas. Todavía no corresponde crear el tag de entrega.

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

| Rol | Correo de demostración |
| --- | --- |
| Instructor | `ana@miniaula.test` |
| Instructor | `diego@miniaula.test` |
| Estudiante | `alex@miniaula.test` |
| Estudiante | `sofia@miniaula.test` |
| Estudiante | `mateo@miniaula.test` |

Contraseña compartida exclusivamente para estos usuarios de demostración: `MiniAula2026!`. El inicio de sesión se habilitará en la segunda etapa; esta primera etapa solo prepara sus datos.

## Variables de entorno

La plantilla [.env.example](.env.example) contiene ejemplos sin credenciales reales. Para desarrollar con Node localmente se puede copiar a `.env`, reemplazando los valores de ejemplo. Los secretos generados dentro de Docker no se escriben en el repositorio.

| Variable | Uso |
| --- | --- |
| `API_PORT`, `WEB_PORT`, `DB_PORT` | Puertos publicados por Compose; por defecto 3000, 8080 y 5432. |
| `PORT` | Puerto de la API al ejecutarla con Node localmente. |
| `DB_NAME`, `DB_USER` | Nombre y usuario de PostgreSQL. |
| `DB_PASSWORD`, `JWT_SECRET` | Valores opcionales para inicializar el volumen de secretos; cambiarlos no rota un volumen existente. |
| `DATABASE_URL` | Conexión de la API y migraciones cuando se ejecutan con Node localmente. |
| `DB_PASSWORD_FILE`, `JWT_SECRET_FILE` | Rutas que usa la API dentro de Docker para leer los secretos. |
| `JWT_EXPIRES_IN` | Expiración prevista para la siguiente etapa de autenticación; por defecto `2h`. |
| `FRONTEND_ORIGIN` | Origen permitido por CORS; Compose lo ajusta a `WEB_PORT`. |
| `VITE_API_URL` | URL base del cliente HTTP; en Docker se compila como `/api`. |
| `VITE_PROXY_TARGET` | Destino del proxy de Vite en desarrollo. |
| `SEED_DEMO` | `true` carga los datos de demostración al iniciar la API. |
| `TEST_DATABASE_URL` | Base exclusiva para pruebas; nunca usar la base de desarrollo o demostración. |

La URL del frontend se establece al compilar con Vite. Si se modifica, hay que reconstruir su imagen.

## Desarrollo y verificación

Para ejecutar las herramientas fuera de los contenedores se necesita Node 22.12 o superior. Usar `npm.cmd` en PowerShell si el equipo bloquea `npm.ps1`.

```sh
npm ci
npm run build
docker compose up -d db
npm test
```

`npm test` crea una base temporal con nombre aleatorio a partir del PostgreSQL de Compose y la elimina al terminar. Comprueba la API de estado, errores, CORS, migraciones, seed y restricciones del modelo sin borrar datos de demostración. Si se define `TEST_DATABASE_URL`, esa base debe ser exclusiva para pruebas.

Para las pruebas de navegador, con los tres servicios levantados:

```sh
npx playwright install chromium
npm run test:e2e
```

Estas pruebas cubren la conexión de React con la API, carga, error con reintento, ausencia de datos, navegación de la SPA y ancho de 375 px. Se puede elegir otra URL mediante `E2E_BASE_URL`.

GitHub Actions ejecuta la compilación, Docker y ambas suites al abrir o actualizar un PR dirigido a `main`. Este flujo verifica el proyecto; la ejecución para la entrega sigue siendo Docker local.

Para desarrollo interactivo, configurar `.env` con una conexión local y credenciales válidas, mantener PostgreSQL levantado y ejecutar `npm run dev:api` y `npm run dev:web` en terminales separadas.

## Modelo y alcance de esta etapa

Se mantienen las seis entidades del enunciado: Usuario, Curso, Leccion, Pregunta, Inscripcion y Progreso. Las claves foráneas y las restricciones únicas impiden repetir inscripciones, progreso u orden de lecciones. La base restringe los intentos a 0–3 y las notas a 0–100. Estas restricciones apoyan las reglas de negocio; sus validaciones y permisos HTTP se implementarán junto con cada flujo.

Se añade `sessionVersion` a Usuario para preparar la invalidación de sesiones en la etapa de autenticación. Los campos `actualizadoEn` permiten registrar cambios; no se añaden entidades nuevas.

La única operación de dominio disponible por HTTP en esta etapa es `GET /api/health`: consulta PostgreSQL y responde 200 si está disponible o 503 si falla. La API no expone todavía cursos, usuarios, contenido de lecciones ni respuestas correctas. Swagger documenta solo las operaciones ya implementadas.

El primer bloque corresponde a RT-B01, RT-B05, RT-B07, RT-B08, RT-B11 y RT-B12; prepara parcialmente RT-B06 y RT-B10. React incorpora la base de RT-F01, RT-F03 y RT-F04 y los estados/configuración de RT-F06 a RT-F09. Los requisitos completos de autenticación y negocio siguen pendientes.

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
