import { useEffect, useMemo, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../firebase/config.js";
import Item from "./Item.jsx";

const POR_PAGINA = 8;

export default function ItemListContainer() {
  const [productos, setProductos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState("");
  const [categoriaActiva, setCategoriaActiva] = useState("TODOS");
  const [pagina, setPagina] = useState(1);

  useEffect(() => {
    const cargarProductos = async () => {
      try {
        setCargando(true);
        const snap = await getDocs(collection(db, "productos"));
        const lista = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
        setProductos(lista);
      } catch (err) {
        console.error("Error cargando productos:", err);
      } finally {
        setCargando(false);
      }
    };
    cargarProductos();
  }, []);

  const categorias = useMemo(() => {
    const setCats = new Set(
      productos.map((p) => (p.categoria || "").toUpperCase()).filter(Boolean)
    );
    return ["TODOS", ...Array.from(setCats)];
  }, [productos]);

  const filtrados = useMemo(() => {
    return productos.filter((p) => {
      const coincideTexto = (p.nombre || "")
        .toLowerCase()
        .includes(busqueda.trim().toLowerCase());
      const catProd = (p.categoria || "").toUpperCase();
      const coincideCat =
        categoriaActiva === "TODOS" || catProd === categoriaActiva;
      return coincideTexto && coincideCat;
    });
  }, [productos, busqueda, categoriaActiva]);

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA));
  const paginaSegura = Math.min(pagina, totalPaginas);
  const visibles = filtrados.slice(
    (paginaSegura - 1) * POR_PAGINA,
    paginaSegura * POR_PAGINA
  );

  return (
    <section className="catalog-page">
      <div className="container">
        <div className="catalog-header">
          <h1 className="catalog-title">PRODUCTOS</h1>
          <input
            type="search"
            className="catalog-search"
            placeholder="Buscar producto..."
            value={busqueda}
            onChange={(e) => {
              setBusqueda(e.target.value);
              setPagina(1);
            }}
            aria-label="Buscar producto"
          />
        </div>

        <div className="catalog-filters" role="group" aria-label="Categorías">
          {categorias.map((cat) => (
            <button
              key={cat}
              type="button"
              className={
                "filter-pill" + (categoriaActiva === cat ? " is-active" : "")
              }
              onClick={() => {
                setCategoriaActiva(cat);
                setPagina(1);
              }}
            >
              {cat}
            </button>
          ))}
        </div>

        {cargando ? (
          <p className="estado">Cargando productos...</p>
        ) : visibles.length === 0 ? (
          <p className="estado">No se encontraron productos.</p>
        ) : (
          <>
            <div className="products-grid">
              {visibles.map((prod) => (
                <Item key={prod.id} {...prod} />
              ))}
            </div>

            {totalPaginas > 1 && (
              <div className="catalog-pagination">
                <button
                  type="button"
                  className="filter-pill"
                  disabled={paginaSegura === 1}
                  onClick={() => setPagina((p) => Math.max(1, p - 1))}
                >
                  ‹ Anterior
                </button>
                <span className="catalog-pagination__info">
                  Página {paginaSegura} de {totalPaginas}
                </span>
                <button
                  type="button"
                  className="filter-pill"
                  disabled={paginaSegura === totalPaginas}
                  onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
                >
                  Siguiente ›
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}