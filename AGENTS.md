# Instrucciones para trabajar en MiniAula

## Alcance y fuente

- Estas instrucciones aplican a todo el proyecto.
- Consultar `Proyecto final — Ingeniería Web 2 1.pdf` antes de cambiar requisitos. Todos los RF-01 a RF-16, RN-01 a RN-08 y requisitos técnicos son obligatorios.
- Las buenas prácticas obligatorias están en la página 8; la arquitectura y los requisitos técnicos, en las páginas 3 a 5; la colaboración y la entrega, en las páginas 10 y 11.
- Si existe `AGENTS.private.md` en la raíz, leerlo como complemento local antes de trabajar. Es un archivo privado: no copiar su contenido a commits, PRs ni documentación pública.

## Estructura y tecnologías

- Mantener un monorepo: backend en `api/`, frontend en `web/` y `docker-compose.yml` en la raíz.
- Usar React con Vite y JavaScript para el frontend.
- Elegir Express o NestJS al inicio y mantener esa elección. Express usa JavaScript con módulos ES (`import`/`export`). El PDF deja pendiente la autorización de TypeScript con NestJS: no asumirla.
- Usar MySQL o PostgreSQL con Sequelize o TypeORM. Gestionar el esquema con migraciones y datos de demostración con un seed reproducible.
- Mantener las seis entidades base: Usuario, Curso, Leccion, Pregunta, Inscripcion y Progreso. Justificar ampliaciones en el README.

## Calidad y arquitectura

- Escribir funciones cortas con una sola responsabilidad y evitar lógica duplicada.
- Organizar el código en archivos por responsabilidad y dominio, con nombres descriptivos y dependencias explícitas. Extraer módulos cuando hagan más clara una responsabilidad o permitan reutilizarla.
- En React, separar páginas, componentes, layouts, rutas, hooks, contextos y servicios. Mantener `App.jsx` como composición de proveedores y rutas; ubicar la lógica de formularios y sesión en hooks y servicios.
- Separar almacenamiento de sesión, configuración del cliente HTTP y operaciones de API por dominio. Mantener los componentes centrados en presentar datos e interacciones.
- En la API, mantener esquemas de validación, middlewares, servicios, serializadores y modelos en sus archivos correspondientes. Definir los modelos por entidad y centralizar la conexión y las asociaciones del ORM.
- Los archivos de entrada pueden reunir exportaciones de módulos relacionados; mantenerlos libres de reglas de negocio.
- Escribir JSX, objetos y condiciones con formato legible; evitar comprimir varias responsabilidades en una línea. Usar el formato compartido de Prettier con `npm run format` y comprobarlo con `npm run format:check`.
- Usar comentarios para explicar decisiones o restricciones que no sean evidentes al leer el código. Mantener las pruebas organizadas por flujo o dominio.
- Aplicar conjuntamente las buenas prácticas del PDF: funciones claras, capas separadas, validación, códigos HTTP correctos, errores consistentes, permisos del servidor y protección de secretos.
- Al refactorizar, conservar los contratos y las reglas de negocio y ejecutar las comprobaciones de los flujos afectados, incluida la compilación y el arranque con Docker cuando corresponda.
- Separar `routes → controllers → services → repositories` o modelos del ORM. Los controladores no contienen reglas de negocio ni consultas directas.
- En NestJS, aplicar los equivalentes del PDF: módulos por dominio, controladores, servicios, DTOs con `class-validator`, guards y un exception filter global.
- Validar `body`, `params` y `query` antes del controlador con Zod o Joi en Express.
- Centralizar errores con una clase propia que incluya código HTTP y el formato `{ error: { code, message, details } }`.
- Usar correctamente 200, 201, 204, 400, 401, 403, 404, 409, 422 y 500. Una lección bloqueada devuelve 403; una inscripción duplicada, 409.
- Implementar paginación con `page` y `limit`, y filtros mediante query strings.
- Registrar peticiones con morgan o pino y mantener la documentación de todos los endpoints mínimos con Swagger en `/api/docs` o una colección de Postman exportada.

## Seguridad y reglas de negocio

- Validar todas las reglas de negocio en el servidor, además de las ayudas de validación del cliente.
- Guardar contraseñas con bcrypt, usar JWT con expiración y comprobar autenticación, rol y permisos sobre cada recurso.
- Comprobar que el instructor sea dueño del curso antes de modificar cursos, lecciones o preguntas. Comprobar inscripción y desbloqueo antes de entregar una lección.
- Un estudiante solo puede consultar su propio progreso y sus propias notas.
- No devolver contraseñas, hashes ni respuestas correctas a estudiantes o visitantes. La calificación se realiza en el servidor; la gestión de preguntas del instructor requiere verificar su propiedad.
- Desbloquear una lección solo cuando la anterior esté completada; si la anterior es un cuestionario, debe estar aprobado.
- Permitir como máximo tres intentos por cuestionario y conservar la mejor nota.
- Impedir inscripciones duplicadas; respetar las restricciones únicas de inscripción por estudiante/curso y progreso por inscripción/lección.
- Crear cursos en borrador; mostrar únicamente publicados en el catálogo y exigir al menos una lección para publicar.
- Un curso con inscritos se archiva, no se elimina.
- El detalle público muestra el temario sin contenido; las lecciones bloqueadas tampoco entregan contenido.
- Configurar helmet, CORS con el origen del frontend y rate limit en el login.
- Mantener secretos en variables de entorno. Nunca versionar `.env`, claves JWT, contraseñas de base de datos, tokens ni llaves privadas. Publicar `.env.example` con valores de ejemplo sin secretos.

## Frontend

- Usar React Router con rutas públicas y rutas protegidas por sesión y por rol.
- Gestionar usuario y token con Context API o Zustand, conservando la sesión al recargar.
- Centralizar las llamadas HTTP en servicios: ningún componente llama directamente a fetch/axios. La instancia configurada adjunta el token y cierra la sesión ante un 401.
- Crear al menos dos hooks personalizados y reutilizar la lógica compartida.
- Validar formularios y mostrar los errores devueltos por la API.
- Cada vista con datos remotos contempla carga, error y estado vacío.
- Diseñar para anchos desde 375 px y usar consistentemente una librería de estilos, como Tailwind, MUI o Bootstrap.
- Obtener la URL de la API desde `VITE_API_URL`; no escribirla directamente en el código.

## Docker, verificación y entrega

- Todo el sistema debe levantarse con `docker compose up --build` sin instalar nada adicional a Docker.
- Incluir tres servicios: API, frontend y base de datos, con un volumen persistente para los datos.
- Proveer un Dockerfile propio de la API y uno multi-etapa para el frontend que compile con Vite y sirva con Nginx.
- El seed incluye como mínimo dos instructores, tres estudiantes y tres cursos publicados con cinco lecciones por curso y al menos un cuestionario en cada curso.
- Antes de dar un cambio por terminado, verificar el flujo afectado, sus permisos, validaciones y errores. Ejecutar las comprobaciones disponibles y reportar las que no se pudieron ejecutar.
- Verificar especialmente bloqueo secuencial, calificación en servidor, límite de intentos, inscripción duplicada y acceso a recursos ajenos cuando el cambio los afecte.
- Mantener el README con instalación mediante Docker, ejecución del seed, variables de entorno, usuarios de prueba y decisiones del modelo.
- La entrega usa Docker local, sin hosting ni almacenamiento en la nube para desplegar la aplicación. Incluir documentación de API, enlace al video de 5 a 8 minutos y tag final `v1.0.0`.

## Colaboración

- Trabajar con ramas y pull requests; mantener commits claros, pequeños y relacionados con una tarea concreta.
- Ambos integrantes deben contribuir al backend y al frontend, crear sus propios PRs y revisar los del compañero.
- Relacionar las tareas y PRs con los códigos RF, RN o RT correspondientes para facilitar su revisión y defensa.
- No modificar el historial compartido ni publicar cambios sin una instrucción que lo autorice.
