import { apiService } from "../../services/apiservices.js";
import { sessionManager } from "../sessionManager.js";
import { toast } from "../toast.js";

document.addEventListener("DOMContentLoaded", () => {
  const user = sessionManager.getUser();

  // 1. Personalizar saludo
  const nameDisplay = document.getElementById("user-name-home");
  if (nameDisplay && user) {
    nameDisplay.textContent = user.nombre.split(" ")[0];
  }

  // 2. Inicializar datos
  cargarProductos();
  sincronizarCarritoInicial();

  // 3. Configurar Buscador
  const searchInput = document.querySelector(".tc-search-bar input");
  searchInput?.addEventListener(
    "input",
    debounce(async (e) => {
      const query = e.target.value;
      if (query.length > 2) {
        try {
          const productos = await apiService.products.search(query);
          renderProductos(productos);
        } catch (err) {
          console.error("Error buscando:", err);
        }
      } else if (query.length === 0) {
        cargarProductos();
      }
    }, 500),
  );

  // 4. Configurar Filtros (Chips)
  const chips = document.querySelectorAll(".tc-chip");
  chips.forEach((chip) => {
    chip.addEventListener("click", async () => {
      chips.forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");

      const textoBoton = chip.textContent.toLowerCase();
      if (textoBoton.includes("todo")) {
        cargarProductos();
      } else {
        const categoria = textoBoton.split(" ")[1] || textoBoton;
        try {
          const productos = await apiService.products.getAll();
          const filtrados = productos.filter((p) =>
            p.categoria?.toLowerCase().includes(categoria.toLowerCase()),
          );
          renderProductos(filtrados);
        } catch (err) {
          console.error("Error filtrando:", err);
        }
      }
    });
  });
});

// --- FUNCIONES DE CARGA Y RENDER ---

async function cargarProductos() {
  const contenedor = document.getElementById("catalogo-productos");
  if (!contenedor) return;

  try {
    contenedor.innerHTML =
      '<p style="grid-column: 1/-1; text-align: center;">Cargando menú del día...</p>';
    const productos = await apiService.products.getAll();
    renderProductos(productos);
  } catch (error) {
    contenedor.innerHTML =
      '<p style="grid-column: 1/-1; text-align: center;">Error al conectar con la cafetería.</p>';
  }
}

function renderProductos(productos) {
  const contenedor = document.getElementById("catalogo-productos");
  if (!contenedor) return;
  contenedor.innerHTML = "";

  if (!productos || productos.length === 0) {
    contenedor.innerHTML =
      '<p style="grid-column: 1/-1; text-align: center;">No se encontraron productos.</p>';
    return;
  }

  productos.forEach((prod) => {
    const card = document.createElement("div");
    card.className = "menu-card";
    card.innerHTML = `
            <div class="card-img" style="height: 180px; background: var(--bg-secondary); overflow:hidden;">
                <img src="${prod.imagenUrl || "/img/placeholder-food.jpg"}" alt="${prod.nombre}" style="width:100%; height:100%; object-fit:cover;">
            </div>
            <div class="card-info" style="padding: 15px;">
                <h4 style="font-weight: 700; margin-bottom: 5px;">${prod.nombre}</h4>
                <p style="font-size: 12px; color: var(--text-secondary); margin-bottom: 15px; height: 32px; overflow: hidden;">${prod.descripcion}</p>
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <span style="font-weight: 900; color: var(--accent);">$${prod.precio.toFixed(2)}</span>
                    <button class="add-to-cart-btn" data-id="${prod._id}" style="background: var(--primary); color: white; border: none; padding: 8px 12px; border-radius: 8px; cursor: pointer;">
                        <i class="fa-solid fa-plus"></i>
                    </button>
                </div>
            </div>
        `;

    card
      .querySelector(".add-to-cart-btn")
      .addEventListener("click", () => agregarAlCarrito(prod));
    contenedor.appendChild(card);
  });
}

// --- LÓGICA DEL CARRITO ---

async function agregarAlCarrito(producto) {
  const user = sessionManager.getUser();
  if (!user) {
    toast.info("Debes iniciar sesión para comprar");
    return;
  }

  const cartKey = `cart_${user.email}`;
  let cart = JSON.parse(localStorage.getItem(cartKey)) || [];

  const index = cart.findIndex((item) => item.productId === producto._id);

  if (index > -1) {
    cart[index].cantidad += 1;
  } else {
    cart.push({
      productId: producto._id,
      nombre: producto.nombre,
      precio: producto.precio,
      imagenUrl: producto.imagenUrl, // <--- AHORA GUARDAMOS LA IMAGEN
      cantidad: 1,
    });
  }

  // 1. Actualizar persistencia local e interfaz
  localStorage.setItem(cartKey, JSON.stringify(cart));
  window.dispatchEvent(new Event("cart-updated"));

  // 2. Sincronizar con el Backend
  try {
    // Limpiamos los items para enviar solo lo que el modelo de la DB necesita
    const itemsParaBackend = cart.map((item) => ({
      productId: item.productId,
      nombre: item.nombre,
      precio: item.precio,
      cantidad: item.cantidad,
    }));

    const total = itemsParaBackend.reduce(
      (acc, item) => acc + item.precio * item.cantidad,
      0,
    );

    await apiService.orders.saveCart(itemsParaBackend, total);

    // 3. Feedback visual exitoso
    const btn = document.querySelector(
      `.add-to-cart-btn[data-id="${producto._id}"]`,
    );
    if (btn) {
      const originalContent = btn.innerHTML;
      const originalBG = btn.style.background;
      btn.innerHTML = '<i class="fa-solid fa-check"></i>';
      btn.style.background = "var(--success)";
      setTimeout(() => {
        btn.innerHTML = originalContent;
        btn.style.background = originalBG;
      }, 1000);
    }
  } catch (error) {
    console.error("Error al sincronizar con el servidor:", error);
  }
}

function actualizarContadorUI() {
  const user = sessionManager.getUser();
  if (!user) return;

  const cartKey = `cart_${user.email}`;
  const cart = JSON.parse(localStorage.getItem(cartKey)) || [];
  const totalItems = cart.reduce((acc, item) => acc + item.cantidad, 0);

  const badge = document.getElementById("cart-count");
  if (badge) {
    if (totalItems > 0) {
      badge.textContent = totalItems;
      badge.style.display = "flex";
    } else {
      badge.style.display = "none";
    }
  }
}

async function sincronizarCarritoInicial() {
  const user = sessionManager.getUser();
  if (!user) return;

  try {
    const serverCart = await apiService.orders.getCart();
    // Verificamos que serverCart traiga items válidos
    if (serverCart && serverCart.items && serverCart.items.length > 0) {
      const cartKey = `cart_${user.email}`;
      localStorage.setItem(cartKey, JSON.stringify(serverCart.items));
      window.dispatchEvent(new Event("cart-updated"));
    }
  } catch (err) {
    console.error("Error al sincronizar carrito inicial:", err);
  }
}

// --- UTILS ---

function debounce(func, wait) {
  let timeout;
  return function (...args) {
    clearTimeout(timeout);
    timeout = setTimeout(() => func.apply(this, args), wait);
  };
}

// Event Listeners y ejecuciones globales
window.addEventListener("cart-updated", actualizarContadorUI);
setTimeout(actualizarContadorUI, 500);
