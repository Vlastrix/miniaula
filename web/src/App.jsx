import { BrowserRouter, Link, Route, Routes } from 'react-router';
import { ArrowRight, BookOpen, CheckCircle2, LoaderCircle, RefreshCw } from 'lucide-react';
import { api } from './services/api';
import { useRemote } from './hooks/useRemote';

function ServiceStatus() {
  const { data, loading, error, reload } = useRemote(api.health);
  if (loading) return <p role="status" className="service-status"><LoaderCircle className="animate-spin" size={18} /> Conectando con MiniAula…</p>;
  if (error) return <div role="alert" className="service-status service-error">
    <p>{error.message}</p>
    <button type="button" onClick={reload}><RefreshCw size={16} /> Reintentar</button>
  </div>;
  if (!data) return <p role="status" className="service-status">No hay información del servicio.</p>;
  return <p role="status" className="service-status"><CheckCircle2 size={18} /> MiniAula está disponible</p>;
}

function Home() {
  return <main id="contenido" className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-6 py-16 sm:px-10">
    <div className="hero-grid grid items-center gap-12 md:grid-cols-[1.2fr_1fr]">
      <section>
        <span className="eyebrow">UN PASO NUEVO CADA DÍA</span>
        <h1 className="mt-5 text-5xl font-extrabold leading-tight tracking-tight sm:text-6xl">Las grandes ideas<br />empiezan <span className="text-indigo-600">en pequeño.</span></h1>
        <p className="mt-6 max-w-lg text-lg leading-relaxed text-slate-600">Un espacio para aprender, practicar y compartir lo que sabes. A tu ritmo, una lección a la vez.</p>
        <a href="#estado" className="primary-link mt-8 inline-flex items-center gap-3 rounded-xl px-5 py-3 font-semibold">Conoce MiniAula <ArrowRight size={18} /></a>
      </section>
      <div aria-hidden="true" className="learning-art rounded-[2rem] p-8 sm:p-12">
        <BookOpen size={76} strokeWidth={1.3} />
        <div className="mt-8 space-y-3">
          <div className="art-line w-3/4" /><div className="art-line w-full" /><div className="art-line w-1/2" />
        </div>
        <p className="mt-10 text-sm font-semibold tracking-wide">Tu próximo paso empieza aquí.</p>
      </div>
    </div>
    <section id="estado" aria-label="Estado de MiniAula" className="mt-14 border-t border-slate-200 pt-6">
      <ServiceStatus />
    </section>
  </main>;
}

function NotFound() {
  return <main id="contenido" className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-6 py-16">
    <p className="eyebrow">PÁGINA NO ENCONTRADA</p>
    <h1 className="my-5 text-4xl font-bold">Aquí todavía no hay una lección.</h1>
    <Link to="/" className="font-semibold text-indigo-600">Volver al inicio</Link>
  </main>;
}

export default function App() {
  return <BrowserRouter>
    <a href="#contenido" className="skip-link">Saltar al contenido</a>
    <div className="flex min-h-screen flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-7 sm:px-10">
        <Link to="/" className="brand flex items-center gap-2 text-xl font-extrabold"><BookOpen size={25} /> MiniAula<span className="text-indigo-600">.</span></Link>
        <span className="text-sm text-slate-500">Aprende a tu ritmo</span>
      </header>
      <Routes><Route path="/" element={<Home />} /><Route path="*" element={<NotFound />} /></Routes>
      <footer className="mx-auto w-full max-w-6xl px-6 py-6 text-sm text-slate-500 sm:px-10">MiniAula · Hecho para seguir aprendiendo.</footer>
    </div>
  </BrowserRouter>;
}
