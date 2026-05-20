import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { productsApi } from "../api/client";

export default function ProductFormPage({ mode }) {
  const isEdit = mode === "edit";
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    title: "",
    category: "",
    description: "",
    price: "",
  });
  const [loading, setLoading] = useState(isEdit);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isEdit) return;
    productsApi
      .get(id)
      .then((p) =>
        setForm({
          title: p.title || "",
          category: p.category || "",
          description: p.description || "",
          price: String(p.price ?? ""),
        })
      )
      .catch((err) =>
        setError(err.response?.data?.error || "Товар не найден")
      )
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  function update(key) {
    return (e) => setForm({ ...form, [key]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const payload = {
        title: form.title,
        category: form.category,
        description: form.description,
        price: Number(form.price),
      };
      const result = isEdit
        ? await productsApi.update(id, payload)
        : await productsApi.create(payload);
      navigate(`/products/${result.id}`);
    } catch (err) {
      setError(err.response?.data?.error || "Ошибка сохранения");
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <div className="page">Загрузка…</div>;

  return (
    <div className="page">
      <h1>{isEdit ? "Изменить товар" : "Новый товар"}</h1>
      <form onSubmit={handleSubmit} className="card">
        <label>
          Название
          <input value={form.title} onChange={update("title")} required />
        </label>
        <label>
          Категория
          <input value={form.category} onChange={update("category")} />
        </label>
        <label>
          Описание
          <textarea
            value={form.description}
            onChange={update("description")}
            rows={4}
          />
        </label>
        <label>
          Цена, ₽
          <input
            type="number"
            value={form.price}
            onChange={update("price")}
            required
            min={0}
          />
        </label>
        {error && <div className="error">{error}</div>}
        <div className="row-actions">
          <button className="btn primary" type="submit" disabled={busy}>
            {busy ? "Сохраняем…" : "Сохранить"}
          </button>
          <button
            className="btn"
            type="button"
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
