/**
 * loader.js mejorado con protección de Roles
 */

async function loadComponent(elementId, path) {
  const container = document.getElementById(elementId);
  if (!container) return;

  try {
    const response = await fetch(path);
    if (!response.ok) throw new Error(`Fallo al cargar ${path}`);

    const html = await response.text();
    console.log(`Contenido de ${path}:`, html.substring(0, 50));
    container.innerHTML = html;

    updateGlobalBadge();

    // Disparar evento
    window.dispatchEvent(
      new CustomEvent("component-loaded", { detail: elementId }),
    );

    console.log(`Componente cargado: ${elementId}`);
    return true; // Indicamos que terminó con éxito
  } catch (err) {
    console.error(`Error cargando componente en ${path}:`, err);
    return false;
  }
}

// --- FUNCIÓN DE PROTECCIÓN DE SIDEBAR ---
function protegerSidebar() {
  const userRaw = localStorage.getItem("user");
  if (!userRaw) return;

  const user = JSON.parse(userRaw);
  const rol = user.rol ? user.rol.trim() : "";

  console.log("Aplicando reglas de seguridad para el rol:", rol);

  const links = {
    menu: document.getElementById("link-menu"),
    market: document.getElementById("link-market"),
    users: document.getElementById("link-users"),
  };

  if (rol === "A_C") {
    // Admin Cafetería: No ve Market ni Usuarios
    if (links.market) links.market.remove();
    if (links.users) links.users.remove();
  } else if (rol === "A") {
    // Admin General: No edita menú (solo lectura)
    if (links.menu) {
      links.menu.style.opacity = "0.5";
      links.menu.style.pointerEvents = "none";
      links.menu.style.filter = "grayscale(1)";
      links.menu.title = "Acceso restringido a Cafetería";
    }
    // El Director sí ve Market y Usuarios (que ya están en el HTML)
  }
}

function updateGlobalBadge() {
  const userRaw = localStorage.getItem("user");
  if (!userRaw) return;
  try {
    const user = JSON.parse(userRaw);
    const cartKey = `cart_${user.email}`;
    const cart = JSON.parse(localStorage.getItem(cartKey)) || [];
    const totalItems = cart.reduce(
      (acc, item) => acc + (item.cantidad || 0),
      0,
    );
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
    console.error(e);
  }
}

// --- INICIALIZACIÓN SECUENCIAL ---
document.addEventListener("DOMContentLoaded", async () => {
  // Cargamos componentes uno por uno con await
  await loadComponent("main-header", "/components/header.html");
  await loadComponent("main-nav", "/components/bottom-nav.html");

  // IMPORTANTE: Esperamos a que el sidebar cargue para aplicar la lógica
  const sidebarCargado = await loadComponent(
    "admin-sidebar",
    "/components/admin-sidebar.html",
  );

  if (sidebarCargado) {
    protegerSidebar();
  }

  updateGlobalBadge();
});

window.addEventListener("cart-updated", () => {
  updateGlobalBadge();
});
