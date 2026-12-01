import { createContext, useContext, useEffect, useState } from "react";

const CarritoContext = createContext();

export function CarritoProvider({ children }) {
  const [carrito, setCarrito] = useState(() => {
    try {
      const guardado = localStorage.getItem("vivero_malva_carrito");
      return guardado ? JSON.parse(guardado) : [];
    } catch {
      return [];
    }
  });

  const [cuponAplicado, setCuponAplicado] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem("vivero_malva_carrito", JSON.stringify(carrito));
    } catch {
      // Ignorar errores de almacenamiento
    }
  }, [carrito]);

  const agregarAlCarrito = (producto, cantidad = 1) => {
    const cantSumar = Math.max(1, Number(cantidad) || 1);
    setCarrito((prev) => {
      const indice = prev.findIndex((item) => item.id === producto.id);
      if (indice > -1) {
        const copia = [...prev];
        copia[indice] = {
          ...copia[indice],
          cantidad: (Number(copia[indice].cantidad) || 1) + cantSumar,
        };
        return copia;
      }
      return [...prev, { ...producto, cantidad: cantSumar }];
    });
  };

  const actualizarCantidad = (id, nuevaCantidad) => {
    const cant = Number(nuevaCantidad);
    if (cant <= 0) {
      eliminarDelCarrito(id);
      return;
    }
    setCarrito((prev) =>
      prev.map((item) => (item.id === id ? { ...item, cantidad: cant } : item))
    );
  };

  const eliminarDelCarrito = (id) => {
    setCarrito((prev) => prev.filter((item) => item.id !== id));
  };

  const vaciarCarrito = () => {
    setCarrito([]);
    setCuponAplicado(null);
  };

  const aplicarCupon = (cupon) => {
    if (!cupon || !cupon.codigo) return;
    const tipo =
      cupon.tipoDescuento === "pesos" || cupon.tipo === "pesos"
        ? "pesos"
        : "porcentaje";
    const valor = Number(
      cupon.valorDescuento ??
        cupon.montoPesos ??
        cupon.monto ??
        cupon.porcentaje ??
        0
    );

    if (Number.isNaN(valor) || valor <= 0) return;

    setCuponAplicado({
      codigo: String(cupon.codigo).trim().toUpperCase(),
      tipoDescuento: tipo,
      valorDescuento: valor,
      porcentaje: tipo === "porcentaje" ? valor : 0,
    });
  };

  const quitarCupon = () => {
    setCuponAplicado(null);
  };

  const subtotalPrecio = carrito.reduce(
    (acc, item) =>
      acc + Number(item.precio || 0) * (Number(item.cantidad) || 1),
    0
  );

  let montoDescuento = 0;
  if (cuponAplicado && subtotalPrecio > 0) {
    const tipo =
      cuponAplicado.tipoDescuento === "pesos" || cuponAplicado.tipo === "pesos"
        ? "pesos"
        : "porcentaje";
    const valor = Number(
      cuponAplicado.valorDescuento ??
        cuponAplicado.montoPesos ??
        cuponAplicado.porcentaje ??
        0
    );

    if (!Number.isNaN(valor) && valor > 0) {
      if (tipo === "pesos") {
        montoDescuento = Math.min(subtotalPrecio, valor);
      } else {
        const pct = Math.min(100, valor);
        montoDescuento = (subtotalPrecio * pct) / 100;
      }
    }
  }

  const totalPrecio = Math.max(0, subtotalPrecio - montoDescuento);
  const totalCantidad = carrito.reduce(
    (acc, item) => acc + (Number(item.cantidad) || 1),
    0
  );

  return (
    <CarritoContext.Provider
      value={{
        carrito,
        agregarAlCarrito,
        actualizarCantidad,
        eliminarDelCarrito,
        vaciarCarrito,
        subtotalPrecio,
        montoDescuento,
        totalPrecio,
        totalCantidad,
        cuponAplicado,
        aplicarCupon,
        quitarCupon,
      }}
    >
      {children}
    </CarritoContext.Provider>
  );
}

export function useCarrito() {
  return useContext(CarritoContext);
}