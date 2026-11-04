import { ArrowRight, BookOpen } from 'lucide-react';
import { Link } from 'react-router';
import ServiceStatus from '../components/ServiceStatus';

export default function Home() {
  return (
    <main
      id="contenido"
      className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-6 py-16 sm:px-10"
    >
      <div className="hero-grid grid items-center gap-12 md:grid-cols-[1.2fr_1fr]">
        <section>
          <span className="eyebrow">UN PASO NUEVO CADA DÍA</span>
          <h1 className="mt-5 text-5xl font-extrabold leading-tight tracking-tight sm:text-6xl">
            Las grandes ideas
            <br />
            empiezan <span className="text-indigo-600">en pequeño.</span>
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-slate-600">
            Un espacio para aprender, practicar y compartir lo que sabes. A tu ritmo, una lección a
            la vez.
          </p>
          <Link
            to="/catalogo"
            className="primary-link mt-8 inline-flex items-center gap-3 rounded-xl px-5 py-3 font-semibold"
          >
            Explorar cursos <ArrowRight size={18} />
          </Link>
        </section>
        <div aria-hidden="true" className="learning-art rounded-[2rem] p-8 sm:p-12">
          <BookOpen size={76} strokeWidth={1.3} />
          <div className="mt-8 space-y-3">
            <div className="art-line w-3/4" />
            <div className="art-line w-full" />
            <div className="art-line w-1/2" />
          </div>
          <p className="mt-10 text-sm font-semibold tracking-wide">Tu próximo paso empieza aquí.</p>
        </div>
      </div>
      <section
        id="estado"
        aria-label="Estado de MiniAula"
        className="mt-14 border-t border-slate-200 pt-6"
      >
        <ServiceStatus />
      </section>
    </main>
  );
}
