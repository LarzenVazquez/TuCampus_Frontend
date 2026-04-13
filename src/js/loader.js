import { socket } from "../services/socketService.js";
import { toast } from "../js/toast.js";

// --- 🚀 1. RECONEXIÓN SEGURA DEL SOCKET ---
// Esperamos a que la línea esté abierta antes de unirnos a la sala
socket.on("connect", () => {
  unirmeAMiSala();
});

// Si por alguna razón cargamos la página y el socket ya estaba conectado:
if (socket.connected) {
  unirmeAMiSala();
}

function unirmeAMiSala() {
  const userRaw = localStorage.getItem("user");
  if (userRaw) {
    const user = JSON.parse(userRaw);
    socket.emit("join_user_room", user.id);
    console.log("✅ WebSocket conectado y escuchando en la sala:", user.id);
  }
}

// --- 🔔 2. ESCUCHAR EVENTOS EN TIEMPO REAL ---

// A. Cuando la comida está lista
socket.on("orden_lista", (data) => {
  console.log("¡Recibí una alerta de la cocina!", data);
  toast.success(data.mensaje || "¡Tu pedido está listo!");
  reproducirSonido();
  guardarNotificacion("🍔 " + (data.mensaje || "Tu pedido de la cafetería está listo para recoger."));
});

// B. Cuando llega un mensaje del chat (Marketplace)
socket.on("receive_message", (data) => {
  // Solo notificamos si el mensaje NO lo enviamos nosotros mismos
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  if (data.senderId !== user.id) {
    toast.info("💬 Nuevo mensaje en el Marketplace");
    reproducirSonido();
    guardarNotificacion("💬 Tienes un nuevo mensaje sobre un producto.");
  }
});

// --- 🔊 3. REPRODUCTOR DE SONIDO ANTIBLOQUEO ---
function reproducirSonido() {
  try {
    const audio = new Audio('/assets/sounds/bell.mp3'); // Asegúrate de que esta ruta exista
    const playPromise = audio.play();
    
    // Manejar el bloqueo de autoplay de Google Chrome
    if (playPromise !== undefined) {
      playPromise.catch(error => {
        console.warn("Navegador bloqueó el sonido. El usuario debe hacer clic en la página antes de escuchar alertas automáticas.");
      });
    }
  } catch(e) {
    console.error("Error al reproducir audio");
  }
}

// --- 📩 4. SISTEMA DE NOTIFICACIONES EN MEMORIA ---
function guardarNotificacion(mensaje) {
  const notificaciones = JSON.parse(localStorage.getItem("notificaciones") || "[]");
  // Agregamos la nueva al principio
  notificaciones.unshift({ mensaje, fecha: new Date(), leida: false });
  localStorage.setItem("notificaciones", JSON.stringify(notificaciones));
  actualizarCampana();
}

function actualizarCampana() {
  const notificaciones = JSON.parse(localStorage.getItem("notificaciones") || "[]");
  const noLeidas = notificaciones.filter(n => !n.leida).length;
  
  const badge = document.getElementById("notif-badge");
  if (badge) {
    if (noLeidas > 0) {
      badge.textContent = noLeidas > 99 ? "99+" : noLeidas;
      badge.style.display = "flex";
      // Efecto visual de rebote
      badge.style.transform = "scale(1.2)";
      setTimeout(() => badge.style.transform = "scale(1)", 200);
    } else {
      badge.style.display = "none";
    }
  }
}

// Lógica de clics de la campana
function configurarBotonesHeader() {
  const btnNotif = document.getElementById("btn-notifications");
  
  // ✅ CORRECCIÓN: Evitamos que el evento del clic se duplique al cambiar de páginas
  if (btnNotif && !btnNotif.dataset.listenerAttached) {
    btnNotif.dataset.listenerAttached = "true";
    
    btnNotif.addEventListener("click", () => {
      const notifs = JSON.parse(localStorage.getItem("notificaciones") || "[]");
      if (notifs.length === 0) {
        toast.info("No tienes notificaciones nuevas.");
      } else {
        const noLeidas = notifs.filter(n => !n.leida);
        if (noLeidas.length > 0) {
          // Mostrar la última notificación
          toast.success(noLeidas[0].mensaje);
        }
        
        // Marcar todas como leídas
        const marcadas = notifs.map(n => ({...n, leida: true}));
        localStorage.setItem("notificaciones", JSON.stringify(marcadas));
        actualizarCampana(); // El puntito rojo desaparece
      }
    });
  }
}

// --- FUNCIONES ORIGINALES DE LOADER.JS ---
async function loadComponent(elementId, path) {
  const container = document.getElementById(elementId);
  if (!container) return;

  try {
    const response = await fetch(path);
    if (!response.ok) throw new Error(`Fallo al cargar ${path}`);

    const html = await response.text();
    container.innerHTML = html;

    updateGlobalBadge();
    actualizarCampana();
    configurarBotonesHeader(); 

    window.dispatchEvent(new CustomEvent("component-loaded", { detail: elementId }));
    return true; 
  } catch (err) {
    console.error(`Error cargando componente en ${path}:`, err);
    return false;
  }
}

function protegerSidebar() {
  const userRaw = localStorage.getItem("user");
  if (!userRaw) return;
  const user = JSON.parse(userRaw);
  const rol = user.rol ? user.rol.trim() : "";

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
    const totalItems = cart.reduce((acc, item) => acc + (item.cantidad || 0), 0);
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

document.addEventListener("DOMContentLoaded", async () => {
  await loadComponent("main-header", "/components/header.html");
  await loadComponent("main-nav", "/components/bottom-nav.html");

  const sidebarCargado = await loadComponent("admin-sidebar", "/components/admin-sidebar.html");
  if (sidebarCargado) protegerSidebar();

  updateGlobalBadge();
  actualizarCampana();
});

window.addEventListener("cart-updated", updateGlobalBadge);