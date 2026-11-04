# Colaboración

1. Actualizar `main` con `git pull --ff-only origin main` y crear una rama por tarea.
2. Implementar un cambio concreto que funcione con los bloques ya integrados.
3. Aplicar el formato con `npm run format`, comprobarlo con `npm run format:check` y ejecutar las pruebas del flujo afectado. Comprobar la identidad del autor y revisar `git diff --cached` antes del commit.
4. Subir la rama por el remoto correspondiente y abrir el PR con la cuenta de su autor.
5. Describir el resultado, los requisitos RF/RN/RT afectados y las comprobaciones ejecutadas. Usar la plantilla de PR.
6. Solicitar y resolver la revisión real del compañero antes de integrar en `main`.

Las comprobaciones de API, frontend y Docker se incorporarán junto con la estructura ejecutable. Cada PR indicará qué se pudo verificar y qué sigue pendiente.

Ambos integrantes deben contribuir a API y React. El número de commits por sí solo no mide el esfuerzo; distribuir tareas reales de forma equilibrada. Las fechas y descripciones deben reflejar el trabajo y las revisiones efectivamente realizados.

El tag de entrega se publica después de verificar la versión final. No se incluyen respaldos locales, secretos ni instrucciones privadas en el repositorio.
