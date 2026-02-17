// Navigate: Componente para redirigir (patear) al usuario.
// Outlet: Componente "hueco" que renderiza la ruta hija (si lo dejamos pasar).
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../contexts/useAuth';

// 1. Componente de Ruta Protegida
export function ProtectedRoute() {
  //1.1 Usamos el contexto de autenticación
  const { isAuthenticated, loading } = useAuth();

  //1.2 Mientras verificamos el estado de autenticación.
  if (loading) return <h1>Cargando...</h1>;

  //1.3 Si no está autenticado, lo mandamos al Login
  if (!isAuthenticated) {
    return <Navigate to="/" replace />; //replace evita que el usuario pueda volver con "atrás"
  }

  //1.4 Si está, dejamos pasar (renderiza la ruta hija)
  return <Outlet />;  //// Outlet es un placeholder donde se pintará <Dashboard />, <Clientes />, etc.
}