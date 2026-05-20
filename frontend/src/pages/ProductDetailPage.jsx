import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { productsApi } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { can } from "../auth/roles";

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [product, setProduct] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    productsApi
      .get(id)
      .then(setProduct)
      .catch((err) =>
        setError(err.response?.data?.error || "Товар не найден")
      )
      .finally(() => setLoading(false));
  }, [id]);

  async function handleDelete() {
    if (!confirm("Удалить товар?")) return;
    try {
      await productsApi.remove(id);
      navigate("/products");
    } catch (err) {
      alert(err.response?.data?.error || "Ошибка удаления");
    }
  }

  if (loading) return <div className="page">Загрузка…</div>;
  if (error) return <div className="page error">{error}</div>;
  if (!product) return null;

  return (
    <div className="page">
      <Link to="/products" className="muted">
        ← К списку
      </Link>
      <h1>{product.title}</h1>
      <p>
        <b>Категория:</b> {product.category || "—"}
      </p>
      <p>
        <b>Цена:</b> {product.price} ₽
      </p>
      <p>
        <b>Описание:</b> {product.description || "—"}
      </p>
      <p className="muted small">ID: {product.id}</p>

      <div className="row-actions">
        {can.editProduct(user?.role) && (
          <Link className="btn primary" to={`/products/${id}/edit`}>
            Изменить
          </Link>
        )}
        {can.deleteProduct(user?.role) && (
          <button className="btn danger" onClick={handleDelete}>
            Удалить
          </button>
        )}
      </div>
    </div>
  );
}
