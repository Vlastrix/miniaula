export default function CourseFields({ course = {} }) {
  return (
    <>
      <label>
        Título del curso
        <input name="titulo" required maxLength={160} defaultValue={course.titulo || ''} />
      </label>
      <label>
        Descripción
        <textarea
          name="descripcion"
          required
          maxLength={10000}
          rows={5}
          defaultValue={course.descripcion || ''}
        />
      </label>
      <div className="grid gap-5 sm:grid-cols-2">
        <label>
          Categoría
          <input name="categoria" required maxLength={60} defaultValue={course.categoria || ''} />
        </label>
        <div>
          <label htmlFor="course-level">Nivel</label>
          <select id="course-level" name="nivel" defaultValue={course.nivel || 'Inicial'}>
            {['Inicial', 'Intermedio', 'Avanzado'].map((level) => (
              <option key={level}>{level}</option>
            ))}
          </select>
        </div>
      </div>
    </>
  );
}
