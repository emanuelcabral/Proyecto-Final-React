# 🌿 Vivero Malva - Tienda Online de Plantas 🪴

¡Llevá el verde a tu casa! Explorá el catálogo, buscá y filtrá por categoría, aplicá cupones, gestioná el carrito y administrá el catálogo y los cupones desde un panel protegido, todo con una navegación fluida y sin recargas de página.

Versión final del proyecto desarrollada con **React, Vite, React Router, Context API y Firebase (Authentication y Firestore)** para la entrega final de **Talento Lab**.

🔗 **Demo online:** `(https://vivero-malva2.vercel.app/)`
📦 **Repositorio:** `(https://github.com/emanuelcabral/Proyecto-Final-React.git)`

---

## 🔗 Badges

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)
![React Router](https://img.shields.io/badge/React_Router-6-CA4245?logo=reactrouter&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-Auth_%26_Firestore-FFCA28?logo=firebase&logoColor=black)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-yellow?logo=javascript&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-blue?logo=css3&logoColor=white)
![GitHub](https://img.shields.io/badge/Deploy-GitHub-222?logo=github)

---

## 🛍️ Cómo usar la tienda

1. Abrí la demo online o levantá el proyecto en tu equipo (ver más abajo).
2. En la **portada**, recorré el slider y las secciones de servicios, destacados, testimonios y planes.
3. Entrá a **Productos**, usá el **buscador en tiempo real**, filtrá por categoría o navegá con la **paginación**.
4. Hacé clic en **Ver detalle** para ver precio, descripción y stock disponible, o agregá directo desde la tarjeta.
5. Administrá tu **carrito** (cantidades, eliminar, vaciar), probá **cupones** de descuento (`%` o `$`) con validación y confirmá la compra descontando stock y registrando el uso del cupón.
6. Iniciá sesión o registrate para entrar a **Gestión (`/admin`)** y administrar productos y cupones.

---

## ⚡ Funcionalidades implementadas

- 🖼️ **Slider de portada** y diseño adaptable con clases de Bootstrap y estilos propios/styled-components
- 🧭 **Navegación sin recargas** con `react-router-dom` y enlaces con `Link` / `NavLink`
- 🔥 **Persistencia en Firebase (Firestore)**: catálogo de productos, control de stock, compras y cupones
- 🔍 **Búsqueda en tiempo real** y **paginación** en el catálogo de productos
- 🛒 **Carrito de compras con Context API (`CarritoContext`)**: agregar, quitar, vaciar, calcular subtotales y descuentos, validar cupones (`%` o `$`) y descontar stock + sumar uso de cupón al comprar
- 🔐 **Autenticación y rutas protegidas (`AuthContext`)**: inicio de sesión y registro con Firebase Authentication, protección de rutas privadas y spinner en verde claro al autenticar
- 🛠️ **Panel de gestión / CRUD (`AdminPanel`)**: creación, lectura, edición y eliminación de productos con validaciones y modal de confirmación, más gestión completa de cupones (porcentaje o monto fijo, usos, vigencia con fechas, activar/desactivar y editar)
- 🎯 **Íconos y feedback visual**: íconos con `react-icons` en navegación, tarjetas y botones, spinner de carga y mensajes claros de error ante fallos o cupones inválidos
- 🧱 **Layout consistente**: `Header`, `NavBar` y `Footer` compartidos en toda la app
- 🚫 **Página 404** para rutas inexistentes
- 🛡️ **Imágenes con respaldo (`SmartImage`)**: bloque alternativo ante fallos de carga

---

## 🗺️ Rutas principales

| Ruta              | Vista                                                        | Acceso   |
| ----------------- | ------------------------------------------------------------ | -------- |
| `/`             | Portada con slider, servicios, destacados y planes           | Público |
| `/productos`    | Catálogo con buscador, filtros por categoría y paginación | Público |
| `/producto/:id` | Detalle de producto                                          | Público |
| `/carrito`      | Carrito, aplicación de cupones y confirmación de compra    | Público |
| `/login`        | Inicio de sesión y registro de usuarios                     | Público |
| `/admin`        | Panel de gestión CRUD de productos y cupones                | Privado  |
| `/*`            | Página de error 404                                         | Público |

---

## 🧰 Tecnologías utilizadas

- **React 18**: componentes funcionales, Context API y hooks (`useState`, `useEffect`, `useContext`)
- **Firebase (Authentication y Cloud Firestore)**: login/registro, base de datos, transacciones de stock y cupones
- **Vite**: entorno de desarrollo y compilación (`npm run dev` / `npm run build`)
- **React Router DOM 6**: ruteo y protección de rutas
- **JavaScript (ES6+)**
- **React Bootstrap / CSS nativo / Styled Components**: estructura adaptable y estilos
- **React Icons**: íconos en botones, navegación y tarjetas

---

## 📁 Estructura del proyecto

```text
vivero-malva-final/
├── public/
│   ├── img/                        # Imágenes de productos, slider y servicios
│   ├── productos.json              # Datos iniciales / respaldo
│   ├── robots.txt                  # Reglas de rastreo para buscadores
│   └── sitemap.xml                 # Mapa del sitio
├── src/
│   ├── components/
│   │   ├── layout/
│   │   │   ├── Layout.jsx          # Estructura general de páginas
│   │   │   ├── Header.jsx          # Barra superior con contacto
│   │   │   ├── NavBar.jsx          # Navegación y contador del carrito
│   │   │   ├── Footer.jsx          # Información institucional y equipo
│   │   │   └── TeamCard.jsx        # Tarjeta de integrante
│   │   ├── Item.jsx                # Tarjeta de producto en catálogo
│   │   ├── ProductCard.jsx         # Tarjeta de producto
│   │   ├── ItemListContainer.jsx   # Catálogo con búsqueda, filtros y paginación
│   │   ├── ItemDetailContainer.jsx # Detalle de producto
│   │   ├── ProtectedRoute.jsx      # Protección de rutas privadas
│   │   ├── Seo.jsx                 # Componente de metadatos SEO
│   │   └── SmartImage.jsx          # Imagen con respaldo ante errores
│   ├── context/
│   │   ├── AuthContext.jsx         # Autenticación con Firebase Auth
│   │   └── CarritoContext.jsx      # Carrito, cupones y lógica de compra
│   ├── firebase/
│   │   └── config.js               # Configuración de Firebase
│   ├── pages/
│   │   ├── Home.jsx
│   │   ├── Cart.jsx
│   │   ├── Login.jsx
│   │   ├── AdminPanel.jsx
│   │   └── NotFound.jsx
│   ├── App.jsx                     # Rutas de la aplicación
│   ├── main.jsx                    # Punto de entrada
│   └── index.css                   # Estilos globales
├── .gitignore
├── index.html
├── package.json
└── vite.config.js

## 🚀 Instalación y uso local

Necesitás tener instalado [Node.js](https://nodejs.org/) 18 o superior y crear un archivo `.env` en la raíz con las credenciales de tu proyecto de Firebase (`VITE_FIREBASE_*`).

```bash
# 1. Clonar el nuevo repositorio
git clone https://github.com/emanuelcabral/Proyecto-Final-React.git
cd vivero-malva-final

# 2. Instalar dependencias
npm install

# 3. Iniciar el servidor de desarrollo
npm run dev
```


## 👨‍💻 Autor

**Emanuel Cabral**

Entrega final del proyecto de **React JS / Talento Lab** (2026).
