import { Route, Routes } from 'react-router';
import MainLayout from '../layouts/MainLayout';
import ProtectedRoute from '../components/ProtectedRoute';
import Home from '../pages/Home';
import NotFound from '../pages/NotFound';
import Auth from '../pages/Auth';
import Profile from '../pages/Profile';
import Account from '../pages/Account';
import Catalog from '../pages/Catalog';
import CourseDetail from '../pages/CourseDetail';
import InstructorCourses from '../pages/InstructorCourses';
import CourseCreate from '../pages/CourseCreate';
import CourseEditor from '../pages/CourseEditor';
import InstructorPanel from '../pages/InstructorPanel';
import MyCourses from '../pages/MyCourses';
import Learn from '../pages/Learn';

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route index element={<Home />} />
        <Route path="catalogo" element={<Catalog />} />
        <Route path="cursos/:id" element={<CourseDetail />} />
        <Route path="login" element={<Auth key="login" />} />
        <Route path="registro" element={<Auth key="registro" register />} />
        <Route element={<ProtectedRoute />}>
          <Route path="perfil" element={<Profile />} />
        </Route>
        <Route element={<ProtectedRoute role="estudiante" />}>
          <Route path="estudiante" element={<Account />} />
          <Route path="mis-cursos" element={<MyCourses />} />
          <Route path="aprender/:courseId" element={<Learn />} />
          <Route path="aprender/:courseId/:lessonId" element={<Learn key="lesson" />} />
        </Route>
        <Route element={<ProtectedRoute role="instructor" />}>
          <Route path="instructor" element={<Account />} />
          <Route path="instructor/cursos" element={<InstructorCourses />} />
          <Route path="instructor/cursos/nuevo" element={<CourseCreate />} />
          <Route path="instructor/cursos/:id" element={<CourseEditor />} />
          <Route path="instructor/cursos/:id/panel" element={<InstructorPanel />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
