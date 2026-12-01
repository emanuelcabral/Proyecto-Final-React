import { Link } from "react-router-dom";
import { FiEye, FiShoppingCart, FiXCircle } from "react-icons/fi";
import SmartImage from "./SmartImage.jsx";
import { useCarrito } from "../context/CarritoContext.jsx";

const iconStyle = {
  marginRight: "6px",
  verticalAlign: "-0.15em",
  flexShrink: 0,
};

export default function Item({ id, nombre, precio, categoria, imagen, stock }) {
  const { agregarAlCarrito } = useCarrito();

  const handleAgregar = () => {
    agregarAlCarrito({ id, nombre, precio, categoria, imagen, stock });
  };

  return (
    <article className="product-card">
      <div className="product-card__media">
        <SmartImage
          className="product-card__img"
          src={imagen}
          alt={nombre}
          fallback=""
        />
        {categoria && (
          <span className="product-card__badge">{categoria}</span>
        )}
      </div>

      <div className="product-card__body">
        <h3 className="product-card__title">{nombre}</h3>
        <p className="product-card__price">
          ${Number(precio).toLocaleString("es-AR")}
        </p>

        <div className="product-card__actions">
          <button
            type="button"
            className="product-card__btn"
            disabled={stock === 0}
            onClick={handleAgregar}
          >
            {stock === 0 ? (
              <>
                <FiXCircle size={15} aria-hidden="true" style={iconStyle} />
                Sin stock
              </>
            ) : (
              <>
                <FiShoppingCart size={15} aria-hidden="true" style={iconStyle} />
                Agregar
              </>
            )}
          </button>

          <Link
            to={`/producto/${id}`}
            className="product-card__btn product-card__btn--outline"
          >
            <FiEye size={15} aria-hidden="true" style={iconStyle} />
            Ver detalle
          </Link>
        </div>
      </div>
    </article>
  );
}