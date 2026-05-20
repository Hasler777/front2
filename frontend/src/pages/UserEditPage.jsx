import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { usersApi } from "../api/client";

export default function UserEditPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    email: "",
    first_name: "",
    last_name: "",
    role: "user",
    password: "",
  });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    usersApi
      .get(id)
      .then((u) =>
        setForm({
          email: u.email,
          first_name: u.first_name,
          last_name: u.last_name,
          role: u.role,
          password: "",
        })
      )
      .catch((err) =>
        setError(err.response?.data?.error || "Не удалось загрузить")
      )
      .finally(() => setLoading(false));
  }, [id]);

  function update(key) {
    return (e) => setForm({ ...form, [key]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const payload = { ...form };
      if (!payload.password) delete payload.password;
      await usersApi.update(id, payload);
      navigate("/users");
    } catch (err) {
      setError(err.response?.data?.error || "Ошибка сохранения");
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <div className="page">Загрузка…</div>;

  return (
    <div className="page">
      <h1>Редактирование пользователя</h1>
      <form className="card" onSubmit={handleSubmit}>
        <label>
          Email
          <input
            type="email"
            value={form.email}
            onChange={update("email")}
            required
          />
        </label>
        <label>
          Имя
          <input value={form.first_name} onChange={update("first_name")} required />
        </label>
        <label>
          Фамилия
          <input value={form.last_name} onChange={update("last_name")} required />
        </label>
        <label>
          Роль
          <select value={form.role} onChange={update("role")}>
            <option value="user">Пользователь</option>
            <option value="seller">Продавец</option>
            <option value="admin">Администратор</option>
          </select>
        </label>
        <label>
          Новый пароль (необязательно)
          <input
            type="password"
            value={form.password}
            onChange={update("password")}
            placeholder="оставьте пустым, если без изменений"
          />
        </label>
        {error && <div className="error">{error}</div>}
        <div className="row-actions">
          <button className="btn primary" disabled={busy}>
            {busy ? "Сохраняем…" : "Сохранить"}
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => navigate(-1)}
            disabled={busy}
          >
            Отмена
          </button>
        </div>
      </form>
    </div>
  );
}
