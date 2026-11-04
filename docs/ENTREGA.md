# Demostración y entrega de MiniAula

Esta guía acompaña al [README](../README.md) y a la [matriz del PDF](VERIFICACION.md). La aplicación se ejecuta localmente con Docker; no requiere hosting. El video todavía debe grabarse y su enlace debe agregarse al README.

## Preparar la demostración

1. Confirmar que todos los PRs estén integrados y realmente revisados por el compañero. Resolver observaciones; repetir los checks afectados.
2. En la versión final de `main`, releer el PDF completo y contrastar RF-01 a RF-16, RN-01 a RN-08 y requisitos técnicos con la matriz. Comprobar también colaboración y entregables.
3. Ejecutar `docker compose up --build`. Revisar `docker compose ps`, frontend, `/api/health` y `/api/docs`. El seed inicial se carga automáticamente.
4. Tener dos ventanas o perfiles de navegador para instructor y estudiante. Usar cuentas de demostración del README o registrar otras; preparar respuestas del cuestionario propio para demostrar reprobar y aprobar.
5. Elegir un curso nuevo para el recorrido. Así no se consumen los tres intentos de los datos preparados para otros ejemplos.

Para comprobar una instalación independiente sin alterar la base habitual, ejecutar Compose con otro nombre de proyecto y puertos libres. El nombre separa sus volúmenes. `docker compose down` conserva datos; no borrar los volúmenes de trabajo durante la preparación.

## Guion del video obligatorio: aproximadamente 7 minutos

| Tiempo    | Mostrar y explicar                                                                                                                                                         |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0:00–0:45 | Ambos se presentan. Mostrar el comando de arranque con Docker y los tres servicios funcionando.                                                                            |
| 0:45–2:30 | Instructor: iniciar sesión, crear/editar un borrador, agregar contenido y un cuestionario con preguntas, ordenar y publicar. Explicar que solo el dueño puede gestionarlo. |
| 2:30–3:30 | Estudiante: catálogo y detalle sin contenido, inscripción y «Mis cursos». Intentar abrir directamente una lección posterior: queda bloqueada sin contenido.                |
| 3:30–5:15 | Completar la introducción; reprobar el cuestionario, mostrar bloqueo; aprobar y continuar. Mostrar nota, mejor nota, intentos y persistencia al recargar.                  |
| 5:15–6:15 | Instructor: abrir/actualizar panel y explicar inscritos, progreso, nota promedio y primera lección pendiente.                                                              |
| 6:15–7:00 | Mostrar Swagger, estructura por capas, migraciones/seed, pruebas y PRs/revisiones reales. Ambos explican código y una regla de negocio.                                    |

Duración permitida: **5 a 8 minutos**, con ambos integrantes hablando. El reparto de explicación puede adaptarse, asegurando participación de ambos. Mostrar acciones reales y resultados legibles; una enumeración de funciones no sustituye la demostración.

Publicar el video en YouTube no listado o Google Drive con acceso para el docente, según el PDF. Añadir el enlace real al README y probarlo desde una sesión sin privilegios de edición. No incluir credenciales personales, tokens o claves en la grabación.

## Defensa de 15 minutos

- 2 minutos: Docker y los servicios.
- 5 minutos: flujos principales de ambos roles.
- 3 minutos: código y decisiones de arquitectura/modelo.
- 5 minutos: preguntas individuales; ambos deben poder explicar también el código del compañero.

Repasar autenticación y revocación; diferencia entre 401, 403 y 409; propiedad de recursos; bloqueo secuencial; transacciones y restricciones únicas; calificación sin claves en el cliente; tres intentos y mejor nota; hooks/servicios React; agregados del panel; migraciones y persistencia Docker.

La rúbrica separa 60 puntos de pareja (funcionalidad 20, API 10, backend 10, React 15, Docker 5) y 40 individuales (Git 5, defensa 35). El PDF penaliza la funcionalidad si Docker no levanta: practicar el arranque completo en el equipo de demostración.

## Cierre

- [ ] PRs integrados, revisiones reales comprobadas y checks aprobados.
- [ ] Revisión completa del PDF repetida sobre `main`, con evidencia y correcciones cerradas.
- [ ] Arranque desde cero, seed, persistencia, permisos y flujos completos comprobados.
- [ ] README, `.env.example` y Swagger revisados.
- [ ] Video grabado, ambos hablando, duración correcta y enlace accesible en README.
- [ ] Defensa preparada por ambos.
- [ ] Crear y publicar `v1.0.0` sobre el commit final verificado, cuando se autorice cerrar la entrega.

El tag se crea al cerrar estos pendientes. La versión candidata de OpenAPI y las pruebas aprobadas no significan que el video o la entrega final ya estén completos.
