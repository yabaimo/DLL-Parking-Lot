import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProtectedRoute({ admin = false }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="full-state">Checking personnel access…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (admin && user.role !== 'administrator') return <Navigate to="/personnel" replace />;
  return <Outlet />;
}
