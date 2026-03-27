/**
 * loader.js
 * Maneja la carga dinamica de componentes (Header, Nav, Sidebar) y
 * la actualizacion reactiva del contador del carrito en tiempo real.
 */

async function loadComponent(elementId, path) {
  const container = document.getElementById(elementId);
  if (!container) return;

  try {
    const response = await fetch(path);
    if (!response.ok) throw new Error(`Fallo al cargar ${path}`);

    const html = await response.text();
    container.innerHTML = html;

    // Tras cargar el HTML, actualizamos el badge de inmediato
    updateGlobalBadge();

    // Disparar evento para que otros scripts sepan que el componente esta listo
    window.dispatchEvent(
      new CustomEvent("component-loaded", { detail: elementId }),
    );

    console.log(`Componente cargado con exito: ${elementId}`);
  } catch (err) {
    console.error(`Error cargando componente en ${path}:`, err);
  }
}

/**
 * Calcula el total de productos desde el localStorage y actualiza
 * todos los elementos con la clase o id "cart-badge" en la pagina.
 */
function updateGlobalBadge() {
  const userRaw = localStorage.getItem("user");
  if (!userRaw) return;

  try {
    const user = JSON.parse(userRaw);
    const cartKey = `cart_${user.email}`;
    const cart = JSON.parse(localStorage.getItem(cartKey)) || [];

    // Sumamos la cantidad total de todos los items (no solo tipos de producto)
    const totalItems = cart.reduce(
      (acc, item) => acc + (item.cantidad || 0),
      0,
    );

    // Buscamos todos los elementos de badge (pueden ser varios en movil/desktop)
    const badges = document.querySelectorAll("#cart-badge, .cart-badge");

    badges.forEach((badge) => {
      if (totalItems > 0) {
        badge.textContent = totalItems > 99 ? "99+" : totalItems;
        badge.style.display = "flex";
      } else {
        badge.style.display = "none";
      }
    });
  } catch (e) {
    console.error("Error al actualizar el badge del carrito:", e);
  }
}

// Inicializacion cuando el DOM este listo
document.addEventListener("DOMContentLoaded", () => {
  // 1. Intentar cargar componentes base
  // Nota: Las rutas deben ser relativas a la raiz del servidor (Vite)
  loadComponent("main-header", "/src/components/header.html");
  loadComponent("main-nav", "/src/components/bottom-nav.html");
  loadComponent("admin-sidebar", "/src/components/admin-sidebar.html");

  // 2. Primera verificacion del badge para elementos estaticos
  updateGlobalBadge();
});

// Escuchar el evento personalizado 'cart-updated' disparado desde storeController o carritoController
window.addEventListener("cart-updated", () => {
  updateGlobalBadge();
});

// Manejo de redirecciones rapidas desde el Nav Inferior o Sidebar
document.addEventListener("click", (e) => {
  const perfilBtn = e.target.closest('[data-page="perfil"]');
  const storeBtn = e.target.closest('[data-page="store"]');

  if (perfilBtn) {
    window.location.href = "/perfil/index.html";
  }
  if (storeBtn) {
    window.location.href = "/store/index.html";
  }
});
