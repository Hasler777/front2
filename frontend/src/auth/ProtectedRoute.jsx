import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "./AuthContext";

export function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <div className="page">Загрузка…</div>;
  if (!user)
    return <Navigate to="/login" replace state={{ from: location }} />;
  if (roles && !roles.includes(user.role)) {
    return (
      <div className="page">
        <h2>Доступ запрещён</h2>
        <p>У вашей роли ({user.role}) нет прав на этот раздел.</p>
      </div>
    );
  }
  return children;
}
