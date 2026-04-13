import { socket } from "../../services/socketService.js";
import { toast } from "../toast.js";

// --- ESCUCHAR ALERTAS DE LA CAFETERÍA ---
socket.on("orden_lista", (data) => {
  // Notificación visual de éxito (dura un poco más en pantalla)
  toast.success(data.mensaje || "¡Tu pedido está listo!");

  try {
    const audio = new Audio('../../assets/sounds/bell.mp3'); 
    audio.play();
  } catch(e) {
    console.log("No se pudo reproducir el sonido de la campana");
  }
});

//roles
async function loadComponent(elementId, path) {
  const container = document.getElementById(elementId);
  if (!container) return;

  try {
    const response = await fetch(path);
    if (!response.ok) throw new Error(`Fallo al cargar ${path}`);

    const html = await response.text();
    container.innerHTML = html;

    updateGlobalBadge();

    window.dispatchEvent(
      new CustomEvent("component-loaded", { detail: elementId }),
    );

    console.log(`Componente cargado: ${elementId}`);
    return true; 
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
    if (links.market) links.market.remove();
    if (links.users) links.users.remove();
  } else if (rol === "A") {
    if (links.menu) {
      links.menu.style.opacity = "0.5";
      links.menu.style.pointerEvents = "none";
      links.menu.style.filter = "grayscale(1)";
      links.menu.title = "Acceso restringido a Cafetería";
    }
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
  await loadComponent("main-header", "/components/header.html");
  await loadComponent("main-nav", "/components/bottom-nav.html");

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