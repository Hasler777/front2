import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "./auth/AuthContext";
import { ROLE_LABELS, can } from "./auth/roles";

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <div className="app">
      <header className="navbar">
        <Link to="/products" className="brand">
          KR2 Shop
        </Link>
        {user && (
          <nav className="nav-links">
            <NavLink to="/products">Товары</NavLink>
            {can.manageUsers(user.role) && (
              <NavLink to="/users">Пользователи</NavLink>
            )}
          </nav>
        )}
        <div className="nav-spacer" />
        {user ? (
          <div className="user-info">
            <span className="muted">
              {user.email} · {ROLE_LABELS[user.role] || user.role}
            </span>
            <button className="btn" onClick={handleLogout}>
              Выйти
            </button>
          </div>
        ) : (
          <div className="user-info">
            <Link className="btn" to="/login">
              Вход
            </Link>
            <Link className="btn primary" to="/register">
              Регистрация
            </Link>
          </div>
        )}
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  );
}
