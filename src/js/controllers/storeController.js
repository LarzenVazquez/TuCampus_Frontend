import { apiService } from "../../services/apiservices.js";
import { sessionManager } from "../sessionManager.js";
import { toast } from "../toast.js";

document.addEventListener("DOMContentLoaded", () => {
  const user = sessionManager.getUser();

  // 1. Personalizar saludo (solo el primer nombre del usuario de la DB)
  const nameDisplay = document.getElementById("user-name-home");
  if (nameDisplay && user) {
    nameDisplay.textContent = user.nombre.split(" ")[0];
  }

  // 2. Inicializar datos de la tienda y sincronizar carrito guardado
  cargarProductos();
  sincronizarCarritoInicial();

  // 3. Configurar Buscador con Debounce
  const searchInput = document.querySelector(".tc-search-bar input");
  if (searchInput) {
    searchInput.addEventListener(
      "input",
      debounce(async (e) => {
        const query = e.target.value.trim();
        if (query.length > 2) {
          try {
            const productos = await apiService.products.search(query);
            renderProductos(productos);
          } catch (err) {
            console.error("Error en la busqueda:", err);
          }
        } else if (query.length === 0) {
          cargarProductos();
        }
      }, 500),
    );
  }

  // 4. Configurar Filtros por Categorias (Chips)
  const chips = document.querySelectorAll(".tc-chip");
  chips.forEach((chip) => {
    chip.addEventListener("click", async () => {
      chips.forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");

      const textoBoton = chip.textContent.toLowerCase();
      if (textoBoton.includes("todo")) {
        cargarProductos();
      } else {
        const categoriaBusqueda = textoBoton.split(" ")[1] || textoBoton;
        try {
          const productos = await apiService.products.getAll();
          const filtrados = productos.filter((p) =>
            p.categoria
              ?.toLowerCase()
              .includes(categoriaBusqueda.toLowerCase()),
          );
          renderProductos(filtrados);
        } catch (err) {
          console.error("Error al filtrar productos:", err);
        }
      }
    });
  });
});

// --- FUNCIONES DE CARGA Y VISUALIZACION ---

async function cargarProductos() {
  const contenedor = document.getElementById("catalogo-productos");
  if (!contenedor) return;

  try {
    contenedor.innerHTML =
      '<p style="grid-column: 1/-1; text-align: center; opacity: 0.6;">Cargando menu del dia...</p>';
    const productos = await apiService.products.getAll();
    renderProductos(productos);
  } catch (error) {
    contenedor.innerHTML =
      '<p style="grid-column: 1/-1; text-align: center; color: var(--accent);">Error al conectar con la cafeteria.</p>';
  }
}

function renderProductos(productos) {
  const contenedor = document.getElementById("catalogo-productos");
  if (!contenedor) return;
  contenedor.innerHTML = "";

  // 1. Filtrar la lista antes de empezar a crear el HTML
  // Solo pasan productos con stock > 0 y estado 'DISPONIBLE' (o 'activo' según tu DB)
  const productosVisibles = productos.filter((prod) => {
    const tieneStock = prod.stock > 0;
    // Ajusta 'DISPONIBLE' por 'activo' si así lo guardas en la base de datos
    const estaActivo = prod.estado === "DISPONIBLE" || prod.estado === "activo";

    return tieneStock && estaActivo;
  });

  // 2. Si después de filtrar no queda nada, mostrar mensaje
  if (!productosVisibles || productosVisibles.length === 0) {
    contenedor.innerHTML =
      '<p style="grid-column: 1/-1; text-align: center; opacity: 0.6;">No hay productos disponibles por el momento.</p>';
    return;
  }

  // 3. Renderizar solo los productos que pasaron el filtro
  productosVisibles.forEach((prod) => {
    const card = document.createElement("div");
    card.className = "menu-card";
card.innerHTML = `
        <a href="/store/producto.html?id=${prod._id}" style="text-decoration: none; color: inherit; display: block;">
            <div class="card-img" style="height: 180px; background: var(--bg-secondary); overflow: hidden; border-radius: 15px 15px 0 0;">
                <img src="${prod.imagenUrl || "/img/placeholder-food.jpg"}" alt="${prod.nombre}" style="width: 100%; height: 100%; object-fit: cover;">
            </div>
            <div class="card-info" style="padding: 15px; padding-bottom: 0;">
                <h4 style="font-weight: 700; margin-bottom: 5px;">${prod.nombre}</h4>
                <p style="font-size: 12px; color: var(--text-secondary); margin-bottom: 10px; height: 32px; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;">${prod.descripcion || ""}</p>
            </div>
        </a>
        <div style="padding: 0 15px 15px 15px; display: flex; justify-content: space-between; align-items: center;">
            <span style="font-weight: 900; color: var(--accent); font-size: 1.1rem;">$${prod.precio.toFixed(2)}</span>
            <button class="add-to-cart-btn" data-id="${prod._id}" style="background: var(--bg-primary); color: var(--text-primary); border: 1px solid var(--border); padding: 10px; border-radius: 10px; cursor: pointer; transition: 0.2s;">
                        <i class="fa-solid fa-plus"></i>
            </button>
        </div>
    `;

    card.querySelector(".add-to-cart-btn").onclick = () =>
      agregarAlCarrito(prod);
    contenedor.appendChild(card);
  });
}

// --- LOGICA DEL CARRITO ---

async function agregarAlCarrito(producto) {
  const user = sessionManager.getUser();
  if (!user) {
    toast.info("Debes iniciar sesión para comprar");
    return;
  }

  const cartKey = `cart_${user.email}`;
  let cart = JSON.parse(localStorage.getItem(cartKey)) || [];

  const index = cart.findIndex((item) => item.productId === producto._id);

  // ✨ VALIDACIÓN DE STOCK AQUÍ
  const cantidadActual = index > -1 ? cart[index].cantidad : 0;
  if (cantidadActual >= producto.stock) {
    toast.warning(`¡Ups! Solo nos quedan ${producto.stock} unidades de ${producto.nombre}.`);
    return; // Cortamos la ejecución, no se agrega nada
  }

  if (index > -1) {
    cart[index].cantidad += 1;
    cart[index].stock = producto.stock; // Actualizamos el stock en memoria
  } else {
    cart.push({
      productId: producto._id,
      nombre: producto.nombre,
      precio: producto.precio,
      imagenUrl: producto.imagenUrl,
      cantidad: 1,
      stock: producto.stock, // ✨ GUARDAMOS EL STOCK DEL PRODUCTO
    });
  }

  // 1. Persistencia local inmediata para respuesta instantanea
  localStorage.setItem(cartKey, JSON.stringify(cart));
  actualizarContadorUI();

  // 2. Sincronizacion con el Backend y feedback visual
  try {
    const total = cart.reduce((acc, i) => acc + i.precio * i.cantidad, 0);
    await apiService.orders.saveCart(cart, total);

    const btn = document.querySelector(
      `.add-to-cart-btn[data-id="${producto._id}"]`,
    );
    if (btn) {
      const originalHTML = btn.innerHTML;
      btn.innerHTML = '<i class="fa-solid fa-check"></i>';
      btn.style.background = "#22c55e";
      setTimeout(() => {
        btn.innerHTML = originalHTML;
        btn.style.background = "var(--bg-primary)";
      }, 800);
    }
  } catch (error) {
    console.error("Fallo al sincronizar carrito con el servidor:", error);
  }
}

function actualizarContadorUI() {
  const user = sessionManager.getUser();
  const badge =
    document.getElementById("cart-count") ||
    document.getElementById("cart-badge");
  if (!user || !badge) return;

  const cart = JSON.parse(localStorage.getItem(`cart_${user.email}`)) || [];
  const totalItems = cart.reduce((acc, item) => acc + item.cantidad, 0);

  if (totalItems > 0) {
    badge.textContent = totalItems > 99 ? "99+" : totalItems;
    badge.style.display = "flex";
  } else {
    badge.style.display = "none";
  }
}

async function sincronizarCarritoInicial() {
  const user = sessionManager.getUser();
  if (!user) return;

  try {
    const serverCart = await apiService.orders.getCart();
    if (serverCart && serverCart.items && serverCart.items.length > 0) {
      localStorage.setItem(
        `cart_${user.email}`,
        JSON.stringify(serverCart.items),
      );
      actualizarContadorUI();
    }
  } catch (err) {
    console.warn("Se usara el carrito local.");
  }
}

function debounce(func, wait) {
  let timeout;
  return function (...args) {
    clearTimeout(timeout);
    timeout = setTimeout(() => func.apply(this, args), wait);
  };
}

window.addEventListener("cart-updated", actualizarContadorUI);
