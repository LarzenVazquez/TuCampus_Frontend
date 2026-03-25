/**
 * loader.js
 * Maneja la carga dinámica de componentes (Header, Nav) y
 * la actualización reactiva del contador del carrito.
 */

async function loadComponent(elementId, path) {
  const container = document.getElementById(elementId);
  if (!container) return;

  try {
    const response = await fetch(path);
    if (!response.ok) throw new Error(`Fallo al cargar ${path}`);
    const html = await response.text();
    container.innerHTML = html;

    // Una vez cargado el HTML (Header o Nav), actualizamos el badge inmediatamente
    updateGlobalBadge();

    console.log(`Componente cargado: ${elementId}`);
  } catch (err) {
    console.error(`Error cargando componente ${path}:`, err);
  }
}

/**
 * Calcula el total de productos en el localStorage y actualiza
 * todos los elementos con id "cart-badge" en la página.
 */
function updateGlobalBadge() {
  const userRaw = localStorage.getItem("user");
  if (!userRaw) return;

  const user = JSON.parse(userRaw);
  const cartKey = `cart_${user.email}`;
  const cart = JSON.parse(localStorage.getItem(cartKey)) || [];

  // Sumamos la cantidad total de todos los items
  const totalItems = cart.reduce((acc, item) => acc + item.cantidad, 0);

  // Buscamos todos los badges (puede haber uno en el header y otro en el móvil)
  const badges = document.querySelectorAll("#cart-badge");

  badges.forEach((badge) => {
    if (totalItems > 0) {
      badge.textContent = totalItems > 99 ? "99+" : totalItems;
      badge.style.display = "flex"; // Se asegura de que sea visible
    } else {
      badge.style.display = "none"; // Se oculta si está vacío
    }
  });
}

// Inicialización cuando el DOM esté listo
document.addEventListener("DOMContentLoaded", () => {
  // Carga de componentes estructurales
  loadComponent("main-header", "/src/components/header.html");
  loadComponent("main-nav", "/src/components/bottom-nav.html");
  loadComponent("admin-sidebar", "/src/components/admin-sidebar.html");

  // Primera verificación del badge
  updateGlobalBadge();
});

// Escuchar el evento personalizado 'cart-updated' disparado desde los controladores
// Esto permite que el badge reaccione en tiempo real sin recargar
window.addEventListener("cart-updated", () => {
  updateGlobalBadge();
});

// Manejo de redirecciones rápidas desde el Nav
document.addEventListener("click", (e) => {
  if (e.target.closest('[data-page="perfil"]')) {
    window.location.href = "/perfil/index.html";
  }
});
