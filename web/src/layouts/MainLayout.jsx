import { Link, Outlet } from 'react-router';
import { BookOpen } from 'lucide-react';
import AccountNavigation from '../components/navigation/AccountNavigation';

export default function MainLayout() {
  return (
    <>
      <a href="#contenido" className="skip-link">
        Saltar al contenido
      </a>
      <div className="flex min-h-screen flex-col">
        <header className="site-header mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-6 py-7 sm:px-10">
          <Link to="/" className="brand flex items-center gap-2 text-xl font-extrabold">
            <BookOpen size={25} /> MiniAula<span className="text-indigo-600">.</span>
          </Link>
          <AccountNavigation />
        </header>
        <Outlet />
        <footer className="mx-auto w-full max-w-6xl px-6 py-6 text-sm text-slate-500 sm:px-10">
          MiniAula · Hecho para seguir aprendiendo.
        </footer>
      </div>
    </>
  );
}
