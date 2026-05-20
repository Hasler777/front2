import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { productsApi } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { can } from "../auth/roles";

export default function ProductsListPage() {
  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      setProducts(await productsApi.list());
    } catch (err) {
      setError(err.response?.data?.error || "Не удалось загрузить товары");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleDelete(id) {
    if (!confirm("Удалить товар?")) return;
    try {
      await productsApi.remove(id);
      load();
    } catch (err) {
      alert(err.response?.data?.error || "Ошибка удаления");
    }
  }

  if (loading) return <div className="page">Загрузка…</div>;
  if (error) return <div className="page error">{error}</div>;

  return (
    <div className="page">
      <div className="page-header">
        <h1>Товары</h1>
        {can.createProduct(user?.role) && (
          <Link className="btn primary" to="/products/new">
            + Создать товар
          </Link>
        )}
      </div>
      {products.length === 0 ? (
        <p className="muted">Товаров пока нет.</p>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th>Название</th>
              <th>Категория</th>
              <th>Цена</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id}>
                <td>
                  <Link to={`/products/${p.id}`}>{p.title}</Link>
                </td>
                <td>{p.category}</td>
                <td>{p.price} ₽</td>
                <td className="row-actions">
                  {can.editProduct(user?.role) && (
                    <Link className="btn" to={`/products/${p.id}/edit`}>
                      Изменить
                    </Link>
                  )}
                  {can.deleteProduct(user?.role) && (
                    <button
                      className="btn danger"
                      onClick={() => handleDelete(p.id)}
                    >
                      Удалить
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
