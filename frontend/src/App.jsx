import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthProvider';
import { ProtectedRoute } from './components/ProtectedRoute';
import { MainLayout } from './components/MainLayout'; // <--- Importamos el Layout
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Clientes } from './pages/Clientes';
import { Planes } from './pages/Planes';
import { Finanzas } from './pages/Finanzas';
import { Inventario } from './pages/Inventario';
import { Ejercicios } from './pages/Ejercicios';
import { Acceso } from './pages/Acceso';
import { Asistencia } from './pages/Asistencia';
import { Equipo } from './pages/Equipo';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Ruta Pública */}
          <Route path="/" element={<Login />} />

          {/* RUTAS PROTEGIDAS */}
          <Route element={<ProtectedRoute />}>

            {/* AQUI APLICAMOS EL LAYOUT A TODAS LAS RUTAS HIJAS */}
            <Route element={<MainLayout />}>

              <Route path="/dashboard" element={<Dashboard />} />

              {/* Placeholder para futuras rutas (las crearemos pronto) */}
              <Route path="/clientes" element={<Clientes />} />
              <Route path="/staff" element={<Equipo />} />
              <Route path="/planes" element={<Planes />} />
              <Route path="/asistencia-historial" element={<Asistencia />} />
              <Route path="/finanzas" element={<Finanzas />} />
              <Route path="/inventario" element={<Inventario />} />
              <Route path="/ejercicios" element={<Ejercicios />} />
              <Route path="/acceso" element={<Acceso />} />



            </Route>

          </Route>

          {/* Manejo de 404 */}
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;