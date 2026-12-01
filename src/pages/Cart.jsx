import { useState } from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { doc, getDoc, increment, runTransaction } from "firebase/firestore";
import { db } from "../firebase/config";
import { useCarrito } from "../context/CarritoContext";
import SmartImage from "../components/SmartImage";

function obtenerFechaHoyArgentina() {
  return new Date().toLocaleDateString("en-CA", {
    timeZone: "America/Argentina/Buenos_Aires",
  });
}

function evaluarCuponFirestore(codigoBuscado, rawData) {
  const data = rawData || {};
  const tipoDescuento =
    data.tipoDescuento === "pesos" || data.tipo === "pesos"
      ? "pesos"
      : "porcentaje";

  const valorRaw =
    tipoDescuento === "pesos"
      ? data.valorDescuento ?? data.montoPesos ?? data.monto ?? data.valor ?? 0
      : data.valorDescuento ?? data.porcentaje ?? data.valor ?? 0;

  const valorDescuento = Number(valorRaw);

  if (data.activo === false) {
    return { valido: false, motivo: `El cupón ${codigoBuscado} está inactivo.` };
  }

  const hoy = obtenerFechaHoyArgentina();
  if (data.fechaInicio && hoy < String(data.fechaInicio)) {
    return {
      valido: false,
      motivo: `El cupón ${codigoBuscado} comienza el ${data.fechaInicio}.`,
    };
  }

  if (data.fechaFin && hoy > String(data.fechaFin)) {
    return {
      valido: false,
      motivo: `El cupón ${codigoBuscado} venció el ${data.fechaFin}.`,
    };
  }

  if (
    data.usosMaximos !== null &&
    data.usosMaximos !== undefined &&
    data.usosMaximos !== ""
  ) {
    const maxUsos = Number(data.usosMaximos);
    const usosActuales = Number(data.usosRealizados || 0);
    if (!Number.isNaN(maxUsos) && usosActuales >= maxUsos) {
      return {
        valido: false,
        motivo: `El cupón ${codigoBuscado} alcanzó su límite de usos (${usosActuales}/${maxUsos}).`,
      };
    }
  }

  if (Number.isNaN(valorDescuento) || valorDescuento <= 0) {
    return {
      valido: false,
      motivo: "El valor de descuento del cupón no es válido.",
    };
  }

  if (tipoDescuento === "porcentaje" && valorDescuento > 100) {
    return {
      valido: false,
      motivo: "El porcentaje del cupón supera el 100%.",
    };
  }

  return {
    valido: true,
    cupon: {
      codigo: codigoBuscado,
      tipoDescuento,
      valorDescuento,
      porcentaje: tipoDescuento === "porcentaje" ? valorDescuento : 0,
    },
  };
}

function formatearBeneficioCupon(cupon) {
  if (!cupon) return "";
  if (cupon.tipoDescuento === "pesos") {
    return `-$${Number(cupon.valorDescuento || 0).toLocaleString("es-AR")}`;
  }
  return `-${Number(cupon.valorDescuento ?? cupon.porcentaje ?? 0)}%`;
}

export default function Cart() {
  const {
    carrito,
    actualizarCantidad,
    eliminarDelCarrito,
    vaciarCarrito,
    subtotalPrecio,
    montoDescuento,
    totalPrecio,
    cuponAplicado,
    aplicarCupon,
    quitarCupon,
  } = useCarrito();

  const [codigoInput, setCodigoInput] = useState("");
  const [errorCupon, setErrorCupon] = useState("");
  const [validandoCupon, setValidandoCupon] = useState(false);

  const [compraFinalizada, setCompraFinalizada] = useState(null);
  const [procesandoCompra, setProcesandoCompra] = useState(false);
  const [errorCompra, setErrorCompra] = useState("");

  const handleAplicarCupon = async (e) => {
    e.preventDefault();
    const codigoBuscado = codigoInput.trim().toUpperCase();
    if (!codigoBuscado || validandoCupon) return;

    setValidandoCupon(true);
    setErrorCupon("");

    try {
      const snap = await getDoc(doc(db, "cupones", codigoBuscado));
      if (!snap.exists()) {
        setErrorCupon(`El cupón "${codigoBuscado}" no existe.`);
        return;
      }

      const resultado = evaluarCuponFirestore(codigoBuscado, snap.data());
      if (!resultado.valido) {
        setErrorCupon(resultado.motivo);
        return;
      }

      aplicarCupon(resultado.cupon);
      setCodigoInput("");
    } catch (err) {
      console.error("Error validando cupón:", err);
      setErrorCupon("No se pudo validar el cupón.");
    } finally {
      setValidandoCupon(false);
    }
  };

  const handleFinalizarCompra = async () => {
    if (!carrito || carrito.length === 0 || procesandoCompra) return;

    setProcesandoCompra(true);
    setErrorCompra("");

    const itemsSnapshot = carrito.map((item) => ({
      id: item.id,
      nombre: item.nombre,
      cantidad: Number(item.cantidad) || 1,
      precio: Number(item.precio) || 0,
    }));
    const subtotalSnapshot = Number(subtotalPrecio ?? totalPrecio) || 0;
    const descuentoSnapshot = Number(montoDescuento) || 0;
    const totalSnapshot = Number(totalPrecio) || 0;
    const cuponSnapshot = cuponAplicado ? { ...cuponAplicado } : null;

    try {
      await runTransaction(db, async (transaction) => {
        const lecturas = await Promise.all(
          itemsSnapshot.map(async (item) => {
            const prodRef = doc(db, "productos", item.id);
            const prodSnap = await transaction.get(prodRef);
            return { item, prodRef, prodSnap };
          })
        );

        let cuponRef = null;
        let cuponSnap = null;
        if (cuponSnapshot?.codigo) {
          cuponRef = doc(db, "cupones", cuponSnapshot.codigo);
          cuponSnap = await transaction.get(cuponRef);
        }

        for (const { item, prodSnap } of lecturas) {
          if (!prodSnap.exists()) {
            throw new Error(`El producto "${item.nombre}" ya no existe.`);
          }
          const stockActual = Number(prodSnap.data().stock ?? 0);
          if (stockActual < item.cantidad) {
            throw new Error(
              `Stock insuficiente para "${item.nombre}" (disponible: ${stockActual}).`
            );
          }
        }

        if (cuponRef && cuponSnap && cuponSnap.exists()) {
          const cData = cuponSnap.data();
          if (
            cData.usosMaximos !== null &&
            cData.usosMaximos !== undefined &&
            cData.usosMaximos !== ""
          ) {
            const maxUsos = Number(cData.usosMaximos);
            const usadosActuales = Number(cData.usosRealizados || 0);
            if (usadosActuales >= maxUsos) {
              throw new Error(
                `El cupón ${cuponSnapshot.codigo} ya no tiene usos disponibles.`
              );
            }
          }
          transaction.update(cuponRef, {
            usosRealizados: increment(1),
          });
        }

        for (const { item, prodRef, prodSnap } of lecturas) {
          const stockActual = Number(prodSnap.data().stock ?? 0);
          const nuevoStock = Math.max(0, stockActual - item.cantidad);
          transaction.update(prodRef, { stock: nuevoStock });
        }
      });

      const numeroOrden = `VM-${Date.now().toString().slice(-6)}`;
      setCompraFinalizada({
        numeroOrden,
        fecha: new Date().toLocaleDateString("es-AR"),
        items: itemsSnapshot,
        subtotal: subtotalSnapshot,
        descuento: descuentoSnapshot,
        cupon: cuponSnapshot,
        total: totalSnapshot,
      });
      quitarCupon();
      vaciarCarrito();
    } catch (error) {
      console.error("Error al descontar stock en la compra:", error);
      setErrorCompra(
        error.message || "No se pudo completar la compra. Intentá nuevamente."
      );
    } finally {
      setProcesandoCompra(false);
    }
  };

  if (compraFinalizada) {
    return (
      <>
        <Helmet>
          <title>Compra confirmada | Vivero Malva</title>
          <meta
            name="description"
            content="Confirmación de tu pedido en Vivero Malva."
          />
          <meta name="robots" content="noindex, nofollow" />
        </Helmet>

        <section className="catalog-page cart-page">
          <div className="container">
            <div className="checkout-success">
              <div className="checkout-success__badge">✓</div>
              <span className="checkout-success__tag">COMPRA CONFIRMADA</span>
              <h1 className="checkout-success__title">
                ¡Gracias por elegir Vivero Malva!
              </h1>
              <p className="checkout-success__text">
                Preparamos el detalle de tu pedido{" "}
                <strong>#{compraFinalizada.numeroOrden}</strong> con fecha{" "}
                <strong>{compraFinalizada.fecha}</strong>.
              </p>

              <div className="checkout-success__summary">
                {compraFinalizada.items.map((item) => (
                  <div key={item.id} className="checkout-success__row">
                    <span className="cart-wrap-text">
                      {item.nombre} × {item.cantidad}
                    </span>
                    <strong className="cart-wrap-text">
                      ${(item.precio * item.cantidad).toLocaleString("es-AR")}
                    </strong>
                  </div>
                ))}

                {compraFinalizada.cupon && (
                  <>
                    <div className="checkout-success__row">
                      <span>Subtotal</span>
                      <strong className="cart-wrap-text">
                        ${compraFinalizada.subtotal.toLocaleString("es-AR")}
                      </strong>
                    </div>
                    <div className="checkout-success__row">
                      <span className="cart-wrap-text">
                        Cupón {compraFinalizada.cupon.codigo} (
                        {formatearBeneficioCupon(compraFinalizada.cupon)})
                      </span>
                      <strong className="cart-wrap-text">
                        -${compraFinalizada.descuento.toLocaleString("es-AR")}
                      </strong>
                    </div>
                  </>
                )}

                <div className="checkout-success__total">
                  <span>Total abonado</span>
                  <strong className="cart-wrap-text">
                    ${compraFinalizada.total.toLocaleString("es-AR")}
                  </strong>
                </div>
              </div>

              <div className="checkout-success__actions">
                <Link
                  to="/productos"
                  className="product-card__btn checkout-success__btn"
                >
                  SEGUIR EXPLORANDO PLANTAS
                </Link>
                <Link to="/" className="filter-pill checkout-success__link">
                  VOLVER AL INICIO
                </Link>
              </div>
            </div>
          </div>
        </section>
      </>
    );
  }

  if (!carrito || carrito.length === 0) {
    return (
      <>
        <Helmet>
          <title>Carrito vacío | Vivero Malva</title>
          <meta
            name="description"
            content="Tu carrito de Vivero Malva está vacío. Explorá nuestro catálogo de plantas y productos."
          />
          <meta name="robots" content="noindex, nofollow" />
        </Helmet>

        <section className="catalog-page cart-page">
          <div className="container cart-empty">
            <h1 className="catalog-title cart-empty__title">
              TU CARRITO ESTÁ VACÍO
            </h1>
            <p className="cart-empty__text cart-wrap-text">
              Explorá nuestro catálogo y sumá las plantas o insumos que necesites.
            </p>
            <Link to="/productos" className="product-card__btn cart-empty__btn">
              IR A PRODUCTOS
            </Link>
          </div>
        </section>
      </>
    );
  }

  const subtotalMostrar = Number(subtotalPrecio ?? totalPrecio ?? 0);
  const descuentoMostrar = Number(montoDescuento ?? 0);
  const totalMostrar = Number(totalPrecio ?? 0);

  return (
    <>
      <Helmet>
        <title>Carrito de compras | Vivero Malva</title>
        <meta
          name="description"
          content="Revisá los productos de tu carrito, aplicá cupones de descuento y finalizá tu compra en Vivero Malva."
        />
        <meta
          name="keywords"
          content="Vivero Malva, iniciar sesión, crear cuenta, registro, administración, plantas, vivero"
        />
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <section className="catalog-page cart-page">
        <div className="container">
          <div className="catalog-header cart-header">
            <h1 className="catalog-title cart-wrap-text">DETALLE DEL CARRITO</h1>
            <button
              type="button"
              className="filter-pill"
              onClick={vaciarCarrito}
              disabled={procesandoCompra}
            >
              Vaciar carrito
            </button>
          </div>

          {errorCompra && (
            <div className="cart-error cart-wrap-text" role="alert">
              {errorCompra}
            </div>
          )}

          <div className="cart-list">
            {carrito.map((item) => {
              const precioUnitario = Number(item.precio || 0);
              const cantidad = Number(item.cantidad || 1);
              const subtotalItem = precioUnitario * cantidad;

              return (
                <article key={item.id} className="cart-item">
                  <div className="cart-item__info">
                    <SmartImage
                      src={item.imagen}
                      alt={item.nombre}
                      className="cart-item__img"
                    />
                    <div className="cart-item__details">
                      <h3 className="cart-item__title cart-wrap-text">
                        {item.nombre}
                      </h3>
                      {item.detalle && (
                        <p className="cart-item__sub cart-wrap-text">
                          {item.detalle}
                        </p>
                      )}
                      <p className="cart-item__unit cart-wrap-text">
                        Unitario: ${precioUnitario.toLocaleString("es-AR")}
                      </p>
                    </div>
                  </div>

                  <div className="cart-item__controls">
                    <div className="cart-qty">
                      <button
                        type="button"
                        className="filter-pill cart-qty__btn"
                        onClick={() => actualizarCantidad(item.id, cantidad - 1)}
                        disabled={procesandoCompra}
                        aria-label="Restar unidad"
                      >
                        -
                      </button>
                      <strong className="cart-qty__value">{cantidad}</strong>
                      <button
                        type="button"
                        className="filter-pill cart-qty__btn"
                        onClick={() => actualizarCantidad(item.id, cantidad + 1)}
                        disabled={procesandoCompra}
                        aria-label="Sumar unidad"
                      >
                        +
                      </button>
                    </div>

                    <div className="cart-item__pricing">
                      <strong className="cart-item__subtotal cart-wrap-text">
                        ${subtotalItem.toLocaleString("es-AR")}
                      </strong>
                      <button
                        type="button"
                        className="filter-pill cart-item__remove"
                        onClick={() => eliminarDelCarrito(item.id)}
                        disabled={procesandoCompra}
                      >
                        Quitar
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="cart-summary">
            <form
              onSubmit={handleAplicarCupon}
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: "8px",
                width: "100%",
              }}
            >
              <input
                type="text"
                className="catalog-search"
                placeholder="Código de cupón (ej: MALVA15)"
                value={codigoInput}
                onChange={(e) => setCodigoInput(e.target.value)}
                disabled={procesandoCompra || validandoCupon}
              />
              <button
                type="submit"
                className="filter-pill"
                disabled={procesandoCompra || validandoCupon}
              >
                {validandoCupon ? "Validando..." : "Aplicar cupón"}
              </button>
              {cuponAplicado && (
                <button
                  type="button"
                  className="filter-pill admin-item__delete"
                  onClick={quitarCupon}
                >
                  Quitar {cuponAplicado.codigo} ({formatearBeneficioCupon(cuponAplicado)})
                </button>
              )}
              {errorCupon && (
                <span
                  className="cart-wrap-text"
                  style={{
                    color: "#c62828",
                    fontSize: "0.88rem",
                    fontWeight: 600,
                  }}
                >
                  {errorCupon}
                </span>
              )}
            </form>

            <div className="cart-summary__total">
              <span className="cart-summary__label cart-wrap-text">
                Subtotal: ${subtotalMostrar.toLocaleString("es-AR")}
                {cuponAplicado && (
                  <>
                    {" "}
                    · Descuento ({cuponAplicado.codigo}{" "}
                    {formatearBeneficioCupon(cuponAplicado)}): -$
                    {descuentoMostrar.toLocaleString("es-AR")}
                  </>
                )}
              </span>
              <h2 className="cart-summary__amount cart-wrap-text">
                Total a pagar: ${totalMostrar.toLocaleString("es-AR")}
              </h2>
            </div>

            <div className="cart-summary__actions">
              <Link to="/productos" className="filter-pill cart-summary__secondary">
                Seguir comprando
              </Link>
              <button
                type="button"
                className="product-card__btn cart-summary__primary"
                onClick={handleFinalizarCompra}
                disabled={procesandoCompra}
              >
                {procesandoCompra ? "PROCESANDO..." : "FINALIZAR COMPRA"}
              </button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}