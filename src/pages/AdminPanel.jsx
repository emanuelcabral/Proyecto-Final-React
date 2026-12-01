import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { db } from "../firebase/config.js";
import SmartImage from "../components/SmartImage.jsx";

const FORM_INICIAL = {
  nombre: "",
  categoria: "Interior",
  precio: "",
  stock: "",
  imagen: "",
  descripcion: "",
};

const CUPON_INICIAL = {
  codigo: "",
  tipoDescuento: "porcentaje", // "porcentaje" | "pesos"
  valorDescuento: "",
  usosMaximos: "",
  fechaInicio: "",
  fechaFin: "",
  activo: true,
};

const CATEGORIAS = [
  "Interior",
  "Exterior",
  "Suculentas",
  "Cactus",
  "Macetas",
  "Sustratos",
  "Herramientas",
  "Fertilizantes",
];

function normalizarCuponDoc(id, data = {}) {
  const tipo =
    data.tipoDescuento === "pesos" || data.tipo === "pesos"
      ? "pesos"
      : "porcentaje";

  const rawValor =
    tipo === "pesos"
      ? data.valorDescuento ?? data.montoPesos ?? data.monto ?? data.valor ?? 0
      : data.valorDescuento ?? data.porcentaje ?? data.valor ?? 0;

  const valorNum = Number(rawValor);
  const valorSeguro = Number.isNaN(valorNum) ? 0 : valorNum;

  return {
    ...data,
    codigo: String(data.codigo || id).trim().toUpperCase(),
    tipoDescuento: tipo,
    valorDescuento: valorSeguro,
    porcentaje: tipo === "porcentaje" ? valorSeguro : 0,
    usosMaximos:
      data.usosMaximos === "" ||
      data.usosMaximos === undefined ||
      data.usosMaximos === null
        ? null
        : Number(data.usosMaximos),
    usosRealizados: Number(data.usosRealizados || 0),
    fechaInicio: data.fechaInicio || "",
    fechaFin: data.fechaFin || "",
    activo: data.activo !== false,
  };
}

function Spinner({ label = "Cargando..." }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "10px",
        padding: "24px 12px",
        color: "#2d4a3e",
        fontWeight: 600,
      }}
      role="status"
      aria-live="polite"
    >
      <span
        style={{
          width: "20px",
          height: "20px",
          border: "3px solid #d5e6da",
          borderTopColor: "#589c3d",
          borderRadius: "50%",
          display: "inline-block",
          animation: "adminSpin 0.8s linear infinite",
        }}
      />
      <span>{label}</span>
      <style>{`@keyframes adminSpin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

export default function AdminPanel() {
  const [productos, setProductos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState("");
  const [guardando, setGuardando] = useState(false);

  const [form, setForm] = useState(FORM_INICIAL);
  const [erroresForm, setErroresForm] = useState({});
  const [editandoId, setEditandoId] = useState(null);
  const [mensaje, setMensaje] = useState({ tipo: "", texto: "" });

  // Modal de confirmación para eliminar producto o cupón
  const [modalEliminar, setModalEliminar] = useState(null);
  const [eliminando, setEliminando] = useState(false);

  // Estados para cupones avanzados + edición
  const [cupones, setCupones] = useState([]);
  const [cargandoCupones, setCargandoCupones] = useState(true);
  const [cuponForm, setCuponForm] = useState(CUPON_INICIAL);
  const [editandoCuponCodigo, setEditandoCuponCodigo] = useState(null);
  const [guardandoCupon, setGuardandoCupon] = useState(false);

  const mostrarAviso = (tipo, texto) => {
    setMensaje({ tipo, texto });
    setTimeout(() => setMensaje({ tipo: "", texto: "" }), 4000);
  };

  const cargarProductos = async () => {
    try {
      setCargando(true);
      setErrorCarga("");
      const snap = await getDocs(collection(db, "productos"));
      const lista = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setProductos(lista);
    } catch (err) {
      console.error("Error al obtener productos:", err);
      setErrorCarga(
        "No se pudieron cargar los productos desde Firestore. Verificá tu conexión o permisos."
      );
    } finally {
      setCargando(false);
    }
  };

  const cargarCupones = async () => {
    try {
      setCargandoCupones(true);
      const snap = await getDocs(collection(db, "cupones"));
      const lista = snap.docs.map((d) => normalizarCuponDoc(d.id, d.data()));
      setCupones(lista);
    } catch (err) {
      console.error("Error al obtener cupones:", err);
      mostrarAviso(
        "error",
        "No se pudieron cargar los cupones desde Firestore."
      );
    } finally {
      setCargandoCupones(false);
    }
  };

  useEffect(() => {
    cargarProductos();
    cargarCupones();
  }, []);

  const validarFormulario = () => {
    const nuevosErrores = {};
    const precioNum = Number(form.precio);
    const stockNum = form.stock === "" ? 0 : Number(form.stock);

    if (!form.nombre.trim()) {
      nuevosErrores.nombre = "El nombre del producto es obligatorio.";
    }
    if (!form.categoria.trim()) {
      nuevosErrores.categoria = "Seleccioná una categoría.";
    }
    if (form.precio === "" || Number.isNaN(precioNum) || precioNum <= 0) {
      nuevosErrores.precio = "El precio debe ser un número mayor a 0.";
    }
    if (Number.isNaN(stockNum) || stockNum < 0 || !Number.isInteger(stockNum)) {
      nuevosErrores.stock = "El stock debe ser un número entero de 0 o más.";
    }

    setErroresForm(nuevosErrores);
    return Object.keys(nuevosErrores).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (erroresForm[name]) {
      setErroresForm((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validarFormulario()) {
      mostrarAviso(
        "error",
        "Revisá los campos marcados: nombre, categoría, precio (> 0) y stock válido."
      );
      return;
    }

    const payload = {
      nombre: form.nombre.trim(),
      categoria: form.categoria,
      precio: Number(form.precio),
      stock: form.stock === "" ? 0 : Number(form.stock),
      imagen: form.imagen.trim(),
      descripcion: form.descripcion.trim(),
    };

    try {
      setGuardando(true);
      if (editandoId) {
        await updateDoc(doc(db, "productos", editandoId), payload);
        mostrarAviso("ok", "Producto actualizado correctamente.");
      } else {
        await addDoc(collection(db, "productos"), payload);
        mostrarAviso("ok", "Producto creado y agregado al catálogo.");
      }

      setForm(FORM_INICIAL);
      setErroresForm({});
      setEditandoId(null);
      await cargarProductos();
    } catch (err) {
      console.error("Error guardando producto:", err);
      mostrarAviso(
        "error",
        "Error al guardar en Firestore. Revisá los permisos (Rules) de tu base."
      );
    } finally {
      setGuardando(false);
    }
  };

  const iniciarEdicion = (prod) => {
    setEditandoId(prod.id);
    setErroresForm({});
    setForm({
      nombre: prod.nombre || "",
      categoria: prod.categoria || "Interior",
      precio: prod.precio ?? "",
      stock: prod.stock ?? 0,
      imagen: prod.imagen || "",
      descripcion: prod.descripcion || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelarEdicion = () => {
    setEditandoId(null);
    setErroresForm({});
    setForm(FORM_INICIAL);
  };

  const cancelarEdicionCupon = () => {
    setEditandoCuponCodigo(null);
    setCuponForm(CUPON_INICIAL);
  };

  const confirmarEliminacion = async () => {
    if (!modalEliminar || eliminando) return;

    try {
      setEliminando(true);
      if (modalEliminar.tipo === "producto") {
        const prod = modalEliminar.item;
        await deleteDoc(doc(db, "productos", prod.id));
        if (editandoId === prod.id) cancelarEdicion();
        mostrarAviso("ok", `Producto "${prod.nombre}" eliminado.`);
        await cargarProductos();
      } else if (modalEliminar.tipo === "cupon") {
        const codigo = modalEliminar.item.codigo;
        await deleteDoc(doc(db, "cupones", codigo));
        if (editandoCuponCodigo === codigo) cancelarEdicionCupon();
        mostrarAviso("ok", `Cupón ${codigo} eliminado.`);
        await cargarCupones();
      }
      setModalEliminar(null);
    } catch (err) {
      console.error("Error eliminando elemento:", err);
      mostrarAviso(
        "error",
        modalEliminar.tipo === "producto"
          ? "No se pudo eliminar el producto."
          : "No se pudo eliminar el cupón."
      );
    } finally {
      setEliminando(false);
    }
  };

  const handleCuponChange = (e) => {
    const { name, value, type, checked } = e.target;
    setCuponForm((prev) => {
      if (name === "tipoDescuento") {
        return {
          ...prev,
          tipoDescuento: value,
          valorDescuento: "",
        };
      }
      return {
        ...prev,
        [name]: type === "checkbox" ? checked : value,
      };
    });
  };

  const iniciarEdicionCupon = (cupon) => {
    const normalizado = normalizarCuponDoc(cupon.codigo, cupon);
    setEditandoCuponCodigo(normalizado.codigo);
    setCuponForm({
      codigo: normalizado.codigo,
      tipoDescuento: normalizado.tipoDescuento,
      valorDescuento:
        normalizado.valorDescuento > 0 ? String(normalizado.valorDescuento) : "",
      usosMaximos:
        normalizado.usosMaximos === null || normalizado.usosMaximos === undefined
          ? ""
          : String(normalizado.usosMaximos),
      fechaInicio: normalizado.fechaInicio || "",
      fechaFin: normalizado.fechaFin || "",
      activo: Boolean(normalizado.activo),
    });
  };

  const handleGuardarCupon = async (e) => {
    e.preventDefault();
    const codigoLimpio = (
      editandoCuponCodigo ? editandoCuponCodigo : cuponForm.codigo
    )
      .trim()
      .toUpperCase();

    const valorNum = Number(cuponForm.valorDescuento);
    const usosNum =
      cuponForm.usosMaximos === "" ? null : Number(cuponForm.usosMaximos);

    if (!codigoLimpio) {
      mostrarAviso("error", "Ingresá un código de cupón.");
      return;
    }

    if (Number.isNaN(valorNum) || valorNum <= 0) {
      mostrarAviso("error", "El valor de descuento debe ser mayor a 0.");
      return;
    }

    if (cuponForm.tipoDescuento === "porcentaje" && valorNum > 100) {
      mostrarAviso("error", "El porcentaje no puede superar el 100%.");
      return;
    }

    if (
      usosNum !== null &&
      (Number.isNaN(usosNum) || usosNum < 1 || !Number.isInteger(usosNum))
    ) {
      mostrarAviso(
        "error",
        "La cantidad de usos debe ser un número entero mayor o igual a 1 (o vacío para ilimitado)."
      );
      return;
    }

    if (
      cuponForm.fechaInicio &&
      cuponForm.fechaFin &&
      cuponForm.fechaFin < cuponForm.fechaInicio
    ) {
      mostrarAviso(
        "error",
        "La fecha de fin no puede ser anterior a la fecha de inicio."
      );
      return;
    }

    const cuponExistente = cupones.find((c) => c.codigo === codigoLimpio);
    const usosRealizadosActuales = Number(cuponExistente?.usosRealizados || 0);
    const esPesos = cuponForm.tipoDescuento === "pesos";

    try {
      setGuardandoCupon(true);
      await setDoc(doc(db, "cupones", codigoLimpio), {
        codigo: codigoLimpio,
        tipoDescuento: esPesos ? "pesos" : "porcentaje",
        valorDescuento: valorNum,
        montoPesos: esPesos ? valorNum : 0,
        porcentaje: esPesos ? 0 : valorNum,
        usosMaximos: usosNum,
        usosRealizados: usosRealizadosActuales,
        fechaInicio: cuponForm.fechaInicio || "",
        fechaFin: cuponForm.fechaFin || "",
        activo: Boolean(cuponForm.activo),
      });

      const estabaEditando = Boolean(editandoCuponCodigo);
      setCuponForm(CUPON_INICIAL);
      setEditandoCuponCodigo(null);
      mostrarAviso(
        "ok",
        estabaEditando
          ? `Cupón ${codigoLimpio} actualizado correctamente.`
          : `Cupón ${codigoLimpio} guardado correctamente.`
      );
      await cargarCupones();
    } catch (err) {
      console.error("Error guardando cupón:", err);
      mostrarAviso("error", "No se pudo guardar el cupón en Firestore.");
    } finally {
      setGuardandoCupon(false);
    }
  };

  const handleToggleActivoCupon = async (cupon) => {
    try {
      const nuevoEstado = !cupon.activo;
      await updateDoc(doc(db, "cupones", cupon.codigo), {
        activo: nuevoEstado,
      });
      setCupones((prev) =>
        prev.map((c) =>
          c.codigo === cupon.codigo ? { ...c, activo: nuevoEstado } : c
        )
      );
      mostrarAviso(
        "ok",
        `Cupón ${cupon.codigo} marcado como ${
          nuevoEstado ? "ACTIVO" : "INACTIVO"
        }.`
      );
    } catch (err) {
      console.error("Error cambiando estado del cupón:", err);
      mostrarAviso("error", "No se pudo actualizar el estado del cupón.");
    }
  };

  const formatearBeneficio = (c) => {
    const norm = normalizarCuponDoc(c.codigo, c);
    if (norm.tipoDescuento === "pesos") {
      return `$${Number(norm.valorDescuento).toLocaleString("es-AR")} OFF`;
    }
    return `${Number(norm.valorDescuento)}% OFF`;
  };

  const formatearUsos = (c) => {
    if (
      c.usosMaximos === null ||
      c.usosMaximos === undefined ||
      c.usosMaximos === ""
    ) {
      return `Usos: ${c.usosRealizados || 0} / Ilimitados`;
    }
    return `Usos: ${c.usosRealizados || 0} / ${c.usosMaximos}`;
  };

  const formatearVigencia = (c) => {
    const desde = c.fechaInicio ? c.fechaInicio : "Sin inicio";
    const hasta = c.fechaFin ? c.fechaFin : "Sin vencimiento";
    return `Vigencia: ${desde} → ${hasta}`;
  };

  const errorStyle = {
    color: "#c62828",
    fontSize: "0.82rem",
    fontWeight: 600,
    marginTop: "2px",
  };

  return (
    <>
      <Helmet>
        <title>Panel de gestión | Vivero Malva</title>
        <meta
          name="description"
          content="Administración de productos, stock y cupones de descuento de Vivero Malva."
        />
        <meta
          name="keywords"
          content="Vivero Malva, iniciar sesión, crear cuenta, registro, administración, plantas, vivero"
        />
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <section className="catalog-page admin-page">
        <div className="container">
          <div className="catalog-header admin-header">
            <h1 className="catalog-title admin-wrap-text">PANEL DE GESTIÓN</h1>
            <span className="admin-count admin-wrap-text">
              Total en catálogo: {productos.length} productos
            </span>
          </div>

          {mensaje.texto && (
            <div
              className={`admin-alert admin-wrap-text ${
                mensaje.tipo === "ok" ? "admin-alert--ok" : "admin-alert--error"
              }`}
              role="alert"
            >
              {mensaje.texto}
            </div>
          )}

          {/* FORMULARIO ALTA / EDICIÓN DE PRODUCTOS */}
          <form onSubmit={handleSubmit} className="admin-form" noValidate>
            <h2 className="admin-form__title admin-wrap-text">
              {editandoId ? "Editar producto" : "Agregar nuevo producto"}
            </h2>

            <div className="admin-form__grid">
              <div className="admin-form__group">
                <label htmlFor="prod-nombre">Nombre *</label>
                <input
                  id="prod-nombre"
                  type="text"
                  name="nombre"
                  className="catalog-search admin-input"
                  placeholder="Ej: Monstera Deliciosa"
                  value={form.nombre}
                  onChange={handleChange}
                  required
                />
                {erroresForm.nombre && (
                  <span className="admin-wrap-text" style={errorStyle}>
                    {erroresForm.nombre}
                  </span>
                )}
              </div>

              <div className="admin-form__group">
                <label htmlFor="prod-categoria">Categoría *</label>
                <select
                  id="prod-categoria"
                  name="categoria"
                  className="catalog-search admin-input"
                  value={form.categoria}
                  onChange={handleChange}
                >
                  {CATEGORIAS.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                {erroresForm.categoria && (
                  <span className="admin-wrap-text" style={errorStyle}>
                    {erroresForm.categoria}
                  </span>
                )}
              </div>

              <div className="admin-form__group">
                <label htmlFor="prod-precio">Precio (ARS) *</label>
                <input
                  id="prod-precio"
                  type="number"
                  name="precio"
                  min="1"
                  step="any"
                  className="catalog-search admin-input"
                  placeholder="Ej: 18500"
                  value={form.precio}
                  onChange={handleChange}
                  required
                />
                {erroresForm.precio && (
                  <span className="admin-wrap-text" style={errorStyle}>
                    {erroresForm.precio}
                  </span>
                )}
              </div>

              <div className="admin-form__group">
                <label htmlFor="prod-stock">Stock *</label>
                <input
                  id="prod-stock"
                  type="number"
                  name="stock"
                  min="0"
                  step="1"
                  className="catalog-search admin-input"
                  placeholder="Ej: 10"
                  value={form.stock}
                  onChange={handleChange}
                />
                {erroresForm.stock && (
                  <span className="admin-wrap-text" style={errorStyle}>
                    {erroresForm.stock}
                  </span>
                )}
              </div>
            </div>

            <div className="admin-form__group admin-form__field">
              <label htmlFor="prod-imagen">URL o ruta de imagen</label>
              <input
                id="prod-imagen"
                type="text"
                name="imagen"
                className="catalog-search admin-input"
                placeholder="Ej: /img/monstera.jpg o https://..."
                value={form.imagen}
                onChange={handleChange}
              />
            </div>

            <div className="admin-form__group admin-form__field">
              <label htmlFor="prod-descripcion">Descripción</label>
              <textarea
                id="prod-descripcion"
                name="descripcion"
                rows="3"
                className="catalog-search admin-input admin-textarea"
                placeholder="Cuidados, luz recomendada, tamaño de maceta..."
                value={form.descripcion}
                onChange={handleChange}
              />
            </div>

            <div className="admin-form__actions">
              <button
                type="submit"
                className="product-card__btn admin-submit-btn"
                disabled={guardando}
              >
                {guardando
                  ? "Guardando..."
                  : editandoId
                  ? "Guardar cambios"
                  : "Crear producto"}
              </button>

              {editandoId && (
                <button
                  type="button"
                  className="filter-pill"
                  onClick={cancelarEdicion}
                  disabled={guardando}
                >
                  Cancelar edición
                </button>
              )}
            </div>
          </form>

          {/* LISTADO DE PRODUCTOS */}
          <h2 className="admin-list-title admin-wrap-text">
            Productos existentes
          </h2>

          {cargando ? (
            <Spinner label="Cargando productos desde Firestore..." />
          ) : errorCarga ? (
            <div
              className="admin-alert admin-alert--error admin-wrap-text"
              role="alert"
            >
              <p style={{ margin: "0 0 10px" }}>{errorCarga}</p>
              <button
                type="button"
                className="filter-pill"
                onClick={cargarProductos}
              >
                Reintentar
              </button>
            </div>
          ) : productos.length === 0 ? (
            <p className="estado">No hay productos cargados aún.</p>
          ) : (
            <div className="admin-list">
              {productos.map((prod) => (
                <article key={prod.id} className="admin-item">
                  <div className="admin-item__info">
                    <SmartImage
                      src={prod.imagen}
                      alt={prod.nombre}
                      fallback=""
                      className="admin-item__img"
                    />
                    <div className="admin-item__details">
                      <span className="admin-item__cat admin-wrap-text">
                        {prod.categoria || "Sin categoría"}
                      </span>
                      <h3 className="admin-item__title admin-wrap-text">
                        {prod.nombre}
                      </h3>
                      <p className="admin-item__meta admin-wrap-text">
                        <strong>
                          ${Number(prod.precio || 0).toLocaleString("es-AR")}
                        </strong>{" "}
                        · Stock: {prod.stock ?? 0}
                      </p>
                      {prod.descripcion && (
                        <p className="admin-item__desc admin-wrap-text">
                          {prod.descripcion}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="admin-item__actions">
                    <button
                      type="button"
                      className="filter-pill"
                      onClick={() => iniciarEdicion(prod)}
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      className="filter-pill admin-item__delete"
                      onClick={() =>
                        setModalEliminar({ tipo: "producto", item: prod })
                      }
                    >
                      Eliminar
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}

          {/* CUPONES DE DESCUENTO (ALTA + EDICIÓN + LISTA) */}
          <form
            onSubmit={handleGuardarCupon}
            className="admin-form"
            style={{ marginTop: "36px" }}
          >
            <h2 className="admin-form__title admin-wrap-text">
              {editandoCuponCodigo
                ? `Editando cupón ${editandoCuponCodigo}`
                : "Cupones de descuento"}
            </h2>

            <div className="admin-form__grid">
              <div className="admin-form__group">
                <label htmlFor="cupon-codigo">Código del cupón *</label>
                <input
                  id="cupon-codigo"
                  type="text"
                  name="codigo"
                  className="catalog-search admin-input"
                  placeholder="Ej: MALVA15"
                  value={cuponForm.codigo}
                  onChange={handleCuponChange}
                  disabled={Boolean(editandoCuponCodigo)}
                  required
                />
              </div>

              <div className="admin-form__group">
                <label htmlFor="cupon-tipo">Tipo de descuento *</label>
                <select
                  id="cupon-tipo"
                  name="tipoDescuento"
                  className="catalog-search admin-input"
                  value={cuponForm.tipoDescuento}
                  onChange={handleCuponChange}
                >
                  <option value="porcentaje">Porcentaje (%)</option>
                  <option value="pesos">Monto fijo en pesos ($)</option>
                </select>
              </div>

              <div className="admin-form__group">
                <label htmlFor="cupon-valor">
                  {cuponForm.tipoDescuento === "porcentaje"
                    ? "Descuento (%) *"
                    : "Descuento en pesos ($) *"}
                </label>
                <input
                  id="cupon-valor"
                  type="number"
                  name="valorDescuento"
                  min="1"
                  max={cuponForm.tipoDescuento === "porcentaje" ? "100" : undefined}
                  step="any"
                  className="catalog-search admin-input"
                  placeholder={
                    cuponForm.tipoDescuento === "porcentaje"
                      ? "Ej: 15"
                      : "Ej: 3000"
                  }
                  value={cuponForm.valorDescuento}
                  onChange={handleCuponChange}
                  required
                />
              </div>

              <div className="admin-form__group">
                <label htmlFor="cupon-usos">
                  Cantidad de usos permitidos (vacío = ilimitado)
                </label>
                <input
                  id="cupon-usos"
                  type="number"
                  name="usosMaximos"
                  min="1"
                  step="1"
                  className="catalog-search admin-input"
                  placeholder="Ej: 50"
                  value={cuponForm.usosMaximos}
                  onChange={handleCuponChange}
                />
              </div>

              <div className="admin-form__group">
                <label htmlFor="cupon-inicio">Fecha de inicio</label>
                <input
                  id="cupon-inicio"
                  type="date"
                  name="fechaInicio"
                  className="catalog-search admin-input"
                  value={cuponForm.fechaInicio}
                  onChange={handleCuponChange}
                />
              </div>

              <div className="admin-form__group">
                <label htmlFor="cupon-fin">Fecha de fin</label>
                <input
                  id="cupon-fin"
                  type="date"
                  name="fechaFin"
                  className="catalog-search admin-input"
                  value={cuponForm.fechaFin}
                  onChange={handleCuponChange}
                />
              </div>
            </div>

            <div className="admin-form__field">
              <label
                htmlFor="cupon-activo"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                <input
                  id="cupon-activo"
                  type="checkbox"
                  name="activo"
                  checked={cuponForm.activo}
                  onChange={handleCuponChange}
                />
                Cupón activo (tilde para habilitar o deshabilitar)
              </label>
            </div>

            <div className="admin-form__actions">
              <button
                type="submit"
                className="product-card__btn admin-submit-btn"
                disabled={guardandoCupon}
              >
                {guardandoCupon
                  ? "Guardando..."
                  : editandoCuponCodigo
                  ? "Guardar cambios del cupón"
                  : "Guardar cupón"}
              </button>

              {editandoCuponCodigo && (
                <button
                  type="button"
                  className="filter-pill"
                  onClick={cancelarEdicionCupon}
                  disabled={guardandoCupon}
                >
                  Cancelar edición
                </button>
              )}
            </div>

            {cargandoCupones ? (
              <Spinner label="Cargando cupones..." />
            ) : (
              cupones.length > 0 && (
                <div className="admin-list" style={{ marginTop: "20px" }}>
                  {cupones.map((c) => (
                    <div key={c.codigo} className="admin-item">
                      <div className="admin-item__details">
                        <strong className="admin-item__title admin-wrap-text">
                          {c.codigo} — {formatearBeneficio(c)}
                        </strong>
                        <p className="admin-item__meta admin-wrap-text">
                          {formatearUsos(c)} · {formatearVigencia(c)}
                        </p>
                        <label
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "6px",
                            marginTop: "6px",
                            fontSize: "0.85rem",
                            fontWeight: 700,
                            color: c.activo ? "#2d6a1e" : "#a61b1b",
                            cursor: "pointer",
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={Boolean(c.activo)}
                            onChange={() => handleToggleActivoCupon(c)}
                          />
                          {c.activo ? "Cupón activo" : "Cupón inactivo"}
                        </label>
                      </div>

                      <div className="admin-item__actions">
                        <button
                          type="button"
                          className="filter-pill"
                          onClick={() => iniciarEdicionCupon(c)}
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          className="filter-pill admin-item__delete"
                          onClick={() =>
                            setModalEliminar({ tipo: "cupon", item: c })
                          }
                        >
                          Eliminar
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )
            )}
          </form>
        </div>

        {/* MODAL DE CONFIRMACIÓN PARA ELIMINAR */}
        {modalEliminar && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-eliminar-titulo"
            onClick={() => !eliminando && setModalEliminar(null)}
            style={{
              position: "fixed",
              inset: 0,
              backgroundColor: "rgba(0, 0, 0, 0.55)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "16px",
              zIndex: 9999,
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                backgroundColor: "#ffffff",
                borderRadius: "10px",
                padding: "24px",
                maxWidth: "420px",
                width: "100%",
                boxShadow: "0 16px 40px rgba(0, 0, 0, 0.25)",
              }}
            >
              <h3
                id="modal-eliminar-titulo"
                className="admin-wrap-text"
                style={{ margin: "0 0 10px", fontSize: "1.15rem" }}
              >
                Confirmar eliminación
              </h3>
              <p
                className="admin-wrap-text"
                style={{ margin: "0 0 20px", color: "#555" }}
              >
                {modalEliminar.tipo === "producto" ? (
                  <>
                    ¿Seguro que querés eliminar{" "}
                    <strong>"{modalEliminar.item.nombre}"</strong> del catálogo?
                  </>
                ) : (
                  <>
                    ¿Seguro que querés eliminar el cupón{" "}
                    <strong>{modalEliminar.item.codigo}</strong>?
                  </>
                )}
              </p>

              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  justifyContent: "flex-end",
                  gap: "10px",
                }}
              >
                <button
                  type="button"
                  className="filter-pill"
                  onClick={() => setModalEliminar(null)}
                  disabled={eliminando}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className="filter-pill admin-item__delete"
                  onClick={confirmarEliminacion}
                  disabled={eliminando}
                >
                  {eliminando ? "Eliminando..." : "Eliminar"}
                </button>
              </div>
            </div>
          </div>
        )}
      </section>
    </>
  );
}