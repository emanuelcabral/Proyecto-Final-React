import { useState } from "react";
import { Link } from "react-router-dom";
import { FiCheck, FiEye, FiShoppingCart } from "react-icons/fi";
import { useCarrito } from "../context/CarritoContext";
import SmartImage from "./SmartImage";

export default function ProductCard({ producto }) {
  const { agregarAlCarrito } = useCarrito();
  const [agregado, setAgregado] = useState(false);

  const handleAgregar = () => {
    agregarAlCarrito(producto, 1);
    setAgregado(true);
    setTimeout(() => {
      setAgregado(false);
    }, 1000);
  };

  return (
    <article className="product-card">
      <div className="product-card__img-wrap">
        <SmartImage
          src={producto.imagen}
          alt={producto.nombre}
          className="product-card__img"
        />
        {producto.categoria && (
          <span className="product-card__badge">{producto.categoria}</span>
        )}
      </div>

      <div className="product-card__body">
        <h3 className="product-card__title">{producto.nombre}</h3>
        <p className="product-card__price">
          ${Number(producto.precio || 0).toLocaleString("es-AR")}
        </p>

        <div className="product-card__actions">
          <button
            type="button"
            className={`product-card__btn ${agregado ? "product-card__btn--added" : ""}`}
            onClick={handleAgregar}
          >
            {agregado ? (
              <>
                <FiCheck size={16} aria-hidden="true" />
                <span>AGREGADO</span>
              </>
            ) : (
              <>
                <FiShoppingCart size={16} aria-hidden="true" />
                <span>AGREGAR</span>
              </>
            )}
          </button>

          <Link to={`/producto/${producto.id}`} className="product-card__detail">
            <FiEye size={16} aria-hidden="true" />
            <span>VER DETALLE</span>
          </Link>
        </div>
      </div>
    </article>
  );
}