import { Route, Routes } from 'react-router';
import MainLayout from '../layouts/MainLayout';
import ProtectedRoute from '../components/ProtectedRoute';
import Home from '../pages/Home';
import NotFound from '../pages/NotFound';
import Auth from '../pages/Auth';
import Profile from '../pages/Profile';
import Account from '../pages/Account';

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route index element={<Home />} />
        <Route path="login" element={<Auth key="login" />} />
        <Route path="registro" element={<Auth key="registro" register />} />
        <Route element={<ProtectedRoute />}>
          <Route path="perfil" element={<Profile />} />
        </Route>
        <Route element={<ProtectedRoute role="estudiante" />}>
          <Route path="estudiante" element={<Account />} />
        </Route>
        <Route element={<ProtectedRoute role="instructor" />}>
          <Route path="instructor" element={<Account />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
