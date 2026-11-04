import { Link } from 'react-router';

export default function NotFound() {
  return (
    <main
      id="contenido"
      className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-6 py-16"
    >
      <p className="eyebrow">PÁGINA NO ENCONTRADA</p>
      <h1 className="my-5 text-4xl font-bold">Aquí todavía no hay una lección.</h1>
      <Link to="/" className="font-semibold text-indigo-600">
        Volver al inicio
      </Link>
    </main>
  );
}
