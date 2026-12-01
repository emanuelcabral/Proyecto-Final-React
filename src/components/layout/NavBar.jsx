import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  FiGrid,
  FiHome,
  FiLogIn,
  FiLogOut,
  FiShoppingBag,
  FiShoppingCart,
  FiSliders,
} from "react-icons/fi";
import { useAuth } from "../../context/AuthContext";
import { useCarrito } from "../../context/CarritoContext";

const iconStyle = {
  marginRight: "6px",
  verticalAlign: "-0.15em",
  flexShrink: 0,
};

export default function NavBar() {
  const { user, logout } = useAuth();
  const { totalCantidad, cantidadTotal, animarCarrito } = useCarrito();
  const navigate = useNavigate();

  const cantidadItems = totalCantidad ?? cantidadTotal ?? 0;

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <nav className="nav" aria-label="Navegación principal">
      <div className="container nav__inner">
        <Link to="/" className="nav__logo">
          <span className="nav__mark">M</span> Vivero Malva
        </Link>

        <ul className="nav__list">
          <li>
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                "nav__link" + (isActive ? " nav__link--active" : "")
              }
            >
              <FiHome size={16} aria-hidden="true" style={iconStyle} />
              Inicio
            </NavLink>
          </li>
          <li>
            <NavLink
              to="/productos"
              className={({ isActive }) =>
                "nav__link" + (isActive ? " nav__link--active" : "")
              }
            >
              <FiGrid size={16} aria-hidden="true" style={iconStyle} />
              Productos
            </NavLink>
          </li>
          <li>
            <NavLink
              to="/carrito"
              className={({ isActive }) =>
                "nav__link" +
                (isActive ? " nav__link--active" : "") +
                (animarCarrito ? " cart-bump" : "")
              }
            >
              <FiShoppingCart size={16} aria-hidden="true" style={iconStyle} />
              Carrito ({cantidadItems})
            </NavLink>
          </li>
          {user && (
            <li>
              <NavLink
                to="/admin"
                className={({ isActive }) =>
                  "nav__link" + (isActive ? " nav__link--active" : "")
                }
              >
                <FiSliders size={16} aria-hidden="true" style={iconStyle} />
                Gestión
              </NavLink>
            </li>
          )}
        </ul>

        <div className="nav__actions">
          {user ? (
            <button
              type="button"
              onClick={handleLogout}
              className="btn btn--small"
            >
              <FiLogOut size={15} aria-hidden="true" style={iconStyle} />
              Salir
            </button>
          ) : (
            <Link to="/login" className="btn btn--small">
              <FiLogIn size={15} aria-hidden="true" style={iconStyle} />
              Ingresar
            </Link>
          )}
          <Link to="/productos" className="btn btn--small nav__cta">
            <FiShoppingBag size={15} aria-hidden="true" style={iconStyle} />
            Comprar ahora
          </Link>
        </div>
      </div>
    </nav>
  );
}