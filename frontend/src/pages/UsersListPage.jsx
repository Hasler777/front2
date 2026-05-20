import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { usersApi } from "../api/client";
import { ROLE_LABELS } from "../auth/roles";
import { useAuth } from "../auth/AuthContext";

export default function UsersListPage() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      setUsers(await usersApi.list());
    } catch (err) {
      setError(err.response?.data?.error || "Ошибка загрузки");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleBlock(id) {
    if (!confirm("Заблокировать пользователя?")) return;
    try {
      await usersApi.block(id);
      load();
    } catch (err) {
      alert(err.response?.data?.error || "Ошибка");
    }
  }

  if (loading) return <div className="page">Загрузка…</div>;
  if (error) return <div className="page error">{error}</div>;

  return (
    <div className="page">
      <h1>Пользователи</h1>
      <table className="table">
        <thead>
          <tr>
            <th>Email</th>
            <th>Имя</th>
            <th>Роль</th>
            <th>Статус</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id} className={u.blocked ? "blocked" : ""}>
              <td>{u.email}</td>
              <td>
                {u.first_name} {u.last_name}
              </td>
              <td>{ROLE_LABELS[u.role] || u.role}</td>
              <td>{u.blocked ? "Заблокирован" : "Активен"}</td>
              <td className="row-actions">
                <Link className="btn" to={`/users/${u.id}`}>
                  Изменить
                </Link>
                {!u.blocked && u.id !== me?.id && (
                  <button
                    className="btn danger"
                    onClick={() => handleBlock(u.id)}
                  >
                    Заблокировать
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
