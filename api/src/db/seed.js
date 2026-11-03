import bcrypt from 'bcrypt';
import { pathToFileURL } from 'node:url';
import { db, Usuario, Curso, Leccion, Pregunta, Inscripcion, Progreso } from './models.js';
import { migrate } from './migrate.js';

const courses = [
  {
    titulo: 'Desarrollo web desde cero', categoria: 'Desarrollo', nivel: 'Inicial',
    descripcion: 'Tu primera página, de la idea al navegador. Aprende HTML semántico, dale vida con CSS y construye una interfaz que funcione en cualquier pantalla.',
    lecciones: [
      ['Una web con propósito', 'Antes de escribir código, piensa en la persona que usará tu página. ¿Qué quiere conseguir? Define una tarea principal y organiza el contenido para ayudarle a completarla.\n\nUna página web combina estructura (HTML), presentación (CSS) e interacción (JavaScript). El navegador interpreta estas tres piezas y construye la interfaz.\n\nEjercicio: elige una página que visitas a menudo. Identifica su navegación, contenido principal y acciones. Dibuja una versión sencilla en papel.'],
      ['HTML: construye una buena base', 'HTML describe el significado del contenido. Usa header para la cabecera, nav para los enlaces de navegación, main para el contenido principal y footer para la información de cierre.\n\nLos títulos h1 a h6 forman una jerarquía. Un enlace navega a un recurso; un botón realiza una acción. Las imágenes informativas necesitan un texto alternativo que explique su propósito.\n\nEjercicio: crea una página con un título principal, dos secciones, una lista y un enlace. Comprueba que el orden se entiende incluso sin estilos.'],
      ['Pausa para practicar', 'Comprueba lo aprendido sobre la estructura de una página. Tienes hasta tres intentos. La mejor nota se conserva y necesitas 70 puntos para continuar.'],
      ['CSS que se adapta', 'CSS permite definir tipografía, color y distribución. Usa variables para repetir decisiones visuales y evita valores arbitrarios que hagan difícil mantener el diseño.\n\nFlexbox organiza elementos en una dimensión; Grid resulta útil para filas y columnas. Con minmax y unidades flexibles puedes crear tarjetas que se adapten al espacio disponible.\n\nEjercicio: convierte tus secciones en tarjetas. Revisa la página a 375 px y en escritorio; el texto debe seguir siendo legible y no debe aparecer desplazamiento horizontal.'],
      ['Tu primer proyecto listo', 'Una interfaz completa contempla la carga, los errores y la ausencia de datos. Los controles necesitan etiquetas y deben poder utilizarse con teclado.\n\nAntes de entregar, revisa enlaces, ortografía, contraste y tamaño de los botones. Pide a otra persona que complete la tarea principal sin explicaciones.\n\nProyecto: termina tu página, revisa su versión móvil y escribe tres decisiones que tomaste para mejorar la experiencia. ¡Ya tienes una base para seguir aprendiendo!'],
    ],
    preguntas: [
      ['¿Qué describe HTML?', ['El significado y la estructura del contenido', 'La configuración de la base de datos', 'Solo los colores de una página']],
      ['¿Qué elemento corresponde a una acción?', ['button', 'footer', 'h1']],
      ['¿Para qué sirve main?', ['Para identificar el contenido principal', 'Para guardar contraseñas', 'Para cargar una hoja de cálculo']],
    ],
  },
  {
    titulo: 'APIs REST con Node.js', categoria: 'Desarrollo', nivel: 'Intermedio',
    descripcion: 'Conecta ideas con datos. Diseña rutas claras, valida entradas y construye una API segura con Node.js, Express y una arquitectura por capas.',
    lecciones: [
      ['El lenguaje de una API', 'Una API es un contrato entre aplicaciones. En REST, las URLs identifican recursos y los métodos HTTP expresan acciones. GET consulta, POST crea, PUT reemplaza y DELETE elimina.\n\nSepara las rutas de los controladores y la lógica de negocio. Un controlador recibe una petición validada, llama a un servicio y devuelve la respuesta.\n\nEjercicio: diseña las rutas para una biblioteca. Piensa en libros, lectores y préstamos antes de escribir código.'],
      ['Validación y errores claros', 'No confíes en los datos recibidos. Valida body, params y query con un esquema antes del controlador. Una entrada inválida debe producir un error consistente y comprensible.\n\nDevuelve 201 al crear, 401 si falta autenticación, 403 si no hay permiso y 409 si la operación entra en conflicto con el estado actual. No incluyas detalles internos en un 500.\n\nEjercicio: define un esquema de creación de libro y un formato único de errores con código, mensaje y detalles.'],
      ['Revisa tu contrato HTTP', 'Pon a prueba tu criterio al diseñar una API. Para aprobar necesitas al menos 70 puntos. Puedes intentarlo hasta tres veces.'],
      ['Autenticación y permisos', 'La autenticación responde quién eres; la autorización determina qué puedes hacer. Un JWT tiene firma y expiración, pero todavía necesitas verificar que el usuario tenga acceso al recurso solicitado.\n\nGuarda hashes de contraseñas con bcrypt. Configura CORS para el origen esperado, limita intentos de acceso y evita registrar tokens o secretos.\n\nEjercicio: describe cómo impedir que un usuario consulte los datos privados de otro cambiando un id en la URL.'],
      ['Persistencia e integración', 'Las restricciones únicas protegen la integridad incluso cuando llegan dos peticiones a la vez. Usa transacciones para operaciones que deben completarse juntas y bloqueos cuando debas leer y actualizar un contador de forma atómica.\n\nLas migraciones registran cambios de esquema; el seed aporta datos de demostración. Documenta las rutas y ejecuta pruebas con una base de datos independiente.\n\nProyecto: completa una API pequeña, documenta sus errores y explica cómo la levantarías desde cero con Docker.'],
    ],
    preguntas: [
      ['¿Qué código indica que se creó un recurso?', ['201', '401', '500']],
      ['¿Dónde deben validarse las reglas de negocio?', ['En el servidor', 'Solo en un botón de React', 'Solo en el README']],
      ['¿Qué permite una transacción?', ['Aplicar operaciones relacionadas de forma atómica', 'Publicar una contraseña', 'Eliminar la validación']],
    ],
  },
  {
    titulo: 'Diseña interfaces que se entienden', categoria: 'Diseño', nivel: 'Inicial',
    descripcion: 'Transforma pantallas en experiencias. Descubre los fundamentos de jerarquía visual, accesibilidad y diseño de interfaces centradas en las personas.',
    lecciones: [
      ['Empieza por las personas', 'Una buena interfaz ayuda a las personas a conseguir algo. Investiga sus objetivos, contexto y dificultades antes de elegir colores o componentes.\n\nEscribe una historia sencilla: como estudiante, quiero retomar mi próxima lección para continuar donde me quedé. Esta frase conecta una necesidad con una decisión de diseño.\n\nEjercicio: habla con alguien que aprendería en línea y anota tres obstáculos que encuentra en las plataformas actuales.'],
      ['Jerarquía y ritmo visual', 'Los títulos, el espacio y el contraste guían la atención. Define qué información se debe leer primero y elimina elementos que compitan sin aportar valor.\n\nUsa una escala tipográfica y una familia de espaciados. Agrupa elementos relacionados y mantén un tratamiento consistente para las mismas acciones.\n\nEjercicio: dibuja una tarjeta de curso. El título y la acción principal deben reconocerse en pocos segundos.'],
      ['Una mirada al diseño', 'Comprueba tus conocimientos de jerarquía, consistencia y accesibilidad. La aprobación requiere 70 puntos y tienes tres intentos.'],
      ['Accesibilidad desde el inicio', 'La accesibilidad mejora la experiencia para muchas personas. Escribe etiquetas claras, conserva el foco visible y garantiza que las acciones puedan hacerse con teclado.\n\nNo comuniques un error solo con color. Acompáñalo con texto y relaciónalo con el campo correspondiente. El contraste debe permitir leer contenido con comodidad.\n\nEjercicio: navega tu pantalla usando únicamente Tab, Enter y Escape. Anota cualquier punto donde no puedas continuar.'],
      ['Del prototipo a la mejora', 'Un prototipo permite probar una idea antes de invertir en una solución completa. Define una tarea observable y evita ayudar a la persona mientras la realiza.\n\nEvalúa también estados vacíos, errores y tiempos de espera. Cada estado debe explicar qué ocurrió y cuál es el siguiente paso.\n\nProyecto: prueba tu diseño con dos personas, anota los problemas y realiza una mejora basada en lo que observaste.'],
    ],
    preguntas: [
      ['¿Qué guía la jerarquía visual?', ['El orden de atención y lectura', 'La contraseña del usuario', 'El servidor de correo']],
      ['¿Cómo comunicar un error?', ['Con texto claro, además de señales visuales', 'Solo con un cambio de color', 'Ocultando el formulario']],
      ['¿Cuándo considerar accesibilidad?', ['Desde el inicio del diseño', 'Únicamente después de publicar', 'Nunca en pantallas pequeñas']],
    ],
  },
];

export async function seed() {
  await db.transaction(async (transaction) => {
    await db.query('SELECT pg_advisory_xact_lock(728105)', { transaction });
    if (await Usuario.findOne({ where: { email: 'ana@miniaula.test' }, transaction })) return;
    const passwordHash = await bcrypt.hash('MiniAula2026!', 12);
    const users = [];
    for (const [nombre, email, rol] of [
      ['Ana Torres', 'ana@miniaula.test', 'instructor'],
      ['Diego Mendoza', 'diego@miniaula.test', 'instructor'],
      ['Alex Rivera', 'alex@miniaula.test', 'estudiante'],
      ['Sofía López', 'sofia@miniaula.test', 'estudiante'],
      ['Mateo Vargas', 'mateo@miniaula.test', 'estudiante'],
    ]) users.push(await Usuario.create({ nombre, email, rol, passwordHash }, { transaction }));
    const created = [];
    for (const [index, template] of courses.entries()) {
      const course = await Curso.create({ titulo: template.titulo, descripcion: template.descripcion, categoria: template.categoria, nivel: template.nivel, estado: 'publicado', instructorId: users[index === 1 ? 1 : 0].id }, { transaction });
      const lessons = [];
      for (const [position, [titulo, contenido]] of template.lecciones.entries()) {
        const lesson = await Leccion.create({ cursoId: course.id, titulo, contenido, tipo: position === 2 ? 'cuestionario' : 'contenido', orden: position + 1, notaMinima: 70 }, { transaction });
        lessons.push(lesson);
        if (position === 2) for (const [enunciado, opciones] of template.preguntas) await Pregunta.create({ leccionId: lesson.id, enunciado, opciones, indiceCorrecto: 0 }, { transaction });
      }
      created.push({ course, lessons });
    }
    const first = await Inscripcion.create({ estudianteId: users[2].id, cursoId: created[0].course.id }, { transaction });
    for (const lesson of created[0].lessons.slice(0, 2)) await Progreso.create({ inscripcionId: first.id, leccionId: lesson.id, completada: true }, { transaction });
    await Progreso.create({ inscripcionId: first.id, leccionId: created[0].lessons[2].id, intentos: 1, mejorNota: 0 }, { transaction });
    const second = await Inscripcion.create({ estudianteId: users[3].id, cursoId: created[1].course.id }, { transaction });
    await Progreso.create({ inscripcionId: second.id, leccionId: created[1].lessons[0].id, completada: true }, { transaction });
    console.log('Seed de demostración aplicado.');
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { await migrate(); await seed(); } finally { await db.close(); }
}
