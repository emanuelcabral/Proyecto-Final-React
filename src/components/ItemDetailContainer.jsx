import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../firebase/config.js";
import SmartImage from "./SmartImage.jsx";
import { useCarrito } from "../context/CarritoContext.jsx";

export default function ItemDetailContainer() {
  const { id } = useParams();
  const { agregarAlCarrito } = useCarrito();

  const [producto, setProducto] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [agregado, setAgregado] = useState(false);

  useEffect(() => {
    const cargarDetalle = async () => {
      try {
        setCargando(true);
        const ref = doc(db, "productos", id);
        const snap = await getDoc(ref);
        if (snap.exists()) {
          setProducto({ id: snap.id, ...snap.data() });
        } else {
          setProducto(null);
        }
      } catch (err) {
        console.error("Error cargando detalle:", err);
        setProducto(null);
      } finally {
        setCargando(false);
      }
    };

    if (id) cargarDetalle();
  }, [id]);

  if (cargando) {
    return (
      <section className="container estado" style={{ padding: "56px 0" }}>
        <p>Cargando detalle del producto...</p>
      </section>
    );
  }

  if (!producto) {
    return (
      <section className="container estado" style={{ padding: "56px 0" }}>
        <h1 className="catalog-title">Producto no encontrado</h1>
        <p style={{ margin: "12px 0 24px" }}>
          No pudimos encontrar el producto solicitado.
        </p>
        <Link to="/productos" className="product-card__btn">
          Volver al catálogo
        </Link>
      </section>
    );
  }

  const handleAgregar = () => {
    agregarAlCarrito(producto);
    setAgregado(true);
    setTimeout(() => setAgregado(false), 1800);
  };

  return (
    <section className="catalog-page">
      <div className="container">
        <div style={{ marginBottom: "20px" }}>
          <Link to="/productos" className="filter-pill" style={{ textDecoration: "none" }}>
            ‹ Volver a productos
          </Link>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
            gap: "32px",
            alignItems: "start",
            background: "#fff",
            padding: "24px",
            borderRadius: "8px",
            border: "1px solid #efefef",
            boxShadow: "0 2px 12px rgba(0,0,0,0.04)",
          }}
        >
          <div style={{ position: "relative", borderRadius: "6px", overflow: "hidden" }}>
            <SmartImage
              src={producto.imagen}
              alt={producto.nombre}
              fallback=""
              style={{
                width: "100%",
                aspectRatio: "4 / 3",
                objectFit: "cover",
                display: "block",
              }}
            />
            {producto.categoria && (
              <span className="product-card__badge">{producto.categoria}</span>
            )}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <h1 className="catalog-title" style={{ fontSize: "1.9rem" }}>
              {producto.nombre}
            </h1>

            <p style={{ fontSize: "1.5rem", fontWeight: 800, color: "#589c3d", margin: 0 }}>
              ${Number(producto.precio || 0).toLocaleString("es-AR")}
            </p>

            {typeof producto.stock === "number" && (
              <p style={{ margin: 0, color: "#555", fontSize: "0.95rem" }}>
                Stock disponible: <strong>{producto.stock}</strong> unidades
              </p>
            )}

            <p style={{ margin: "6px 0 10px", lineHeight: 1.6, color: "#333" }}>
              {producto.descripcion ||
                "Ejemplar seleccionado en Vivero Malva con asesoramiento de cuidado y sustrato ideal."}
            </p>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "12px" }}>
              <button
                type="button"
                className="product-card__btn"
                disabled={producto.stock === 0}
                onClick={handleAgregar}
              >
                {producto.stock === 0
                  ? "Sin stock"
                  : agregado
                  ? "¡Agregado!"
                  : "Agregar al carrito"}
              </button>

              <Link
                to="/carrito"
                className="product-card__btn product-card__btn--outline"
              >
                Ir al carrito
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}