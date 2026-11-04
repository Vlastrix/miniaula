export default function ProfileSummary({ user }) {
  return (
    <aside className="panel profile-card">
      <div className="avatar">
        {user.nombre
          .split(' ')
          .map((part) => part[0])
          .slice(0, 2)
          .join('')}
      </div>
      <h2>{user.nombre}</h2>
      <span className="role-pill">{user.rol === 'instructor' ? 'Instructor' : 'Estudiante'}</span>
      <p className="muted mt-4">Cada día es una oportunidad para aprender algo nuevo.</p>
    </aside>
  );
}
