import { socket } from "../services/socketService.js";
import { toast } from "../js/toast.js";

socket.on("connect", () => {
  console.log("✅ Conectado al servidor de WebSockets con ID:", socket.id);
  unirmeAMiSala();
});

if (socket.connected) {
  unirmeAMiSala();
}

function unirmeAMiSala() {
  const userRaw = localStorage.getItem("user");
  if (userRaw) {
    const user = JSON.parse(userRaw);
    socket.emit("join_user_room", user.id);
    console.log("📡 Pidiendo al backend unirme a la sala del usuario:", user.id);
  } else {
    console.warn("No hay sesión, no me puedo unir a ninguna sala.");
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
  notificaciones.unshift({ mensaje, fecha: new Date(), leida: false });
  
  // Guardamos máximo las últimas 20 para no saturar la memoria
  if (notificaciones.length > 20) notificaciones.pop();
  
  localStorage.setItem("notificaciones", JSON.stringify(notificaciones));
  actualizarCampana();

  // Si el usuario tiene la cajita abierta justo en este momento, la actualizamos en tiempo real
  const dropdown = document.getElementById("notif-dropdown");
  if (dropdown && dropdown.style.display === "flex") {
    renderizarNotificaciones();
  }
}

function actualizarCampana() {
  const notificaciones = JSON.parse(localStorage.getItem("notificaciones") || "[]");
  const noLeidas = notificaciones.filter(n => !n.leida).length;
  
  const badge = document.getElementById("notif-badge");
  if (badge) {
    if (noLeidas > 0) {
      badge.textContent = noLeidas > 99 ? "99+" : noLeidas;
      badge.style.display = "flex";
      badge.style.transform = "scale(1.2)";
      setTimeout(() => badge.style.transform = "scale(1)", 200);
    } else {
      badge.style.display = "none";
    }
  }
}

// ✨ NUEVO: Dibuja la lista en el Dropdown
function renderizarNotificaciones() {
  const notifList = document.getElementById("notif-list");
  if (!notifList) return;

  const notifs = JSON.parse(localStorage.getItem("notificaciones") || "[]");

  if (notifs.length === 0) {
    notifList.innerHTML = `
      <div style="padding: 40px 20px; text-align: center; color: var(--text-secondary);">
        <i class="fa-solid fa-bell-slash" style="font-size: 2rem; opacity: 0.3; margin-bottom: 15px;"></i>
        <p style="margin: 0; font-size: 0.9rem;">No tienes notificaciones nuevas</p>
      </div>`;
    return;
  }

  notifList.innerHTML = notifs.map(n => {
    const date = new Date(n.fecha);
    const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const isUnread = !n.leida;
    
    // Si no está leída, le damos un fondito sutil morado y un borde lateral
    const bgClass = isUnread ? 'background: rgba(139, 92, 246, 0.05);' : 'background: transparent;';
    const borderClass = isUnread ? 'border-left: 4px solid var(--accent);' : 'border-left: 4px solid transparent;';

    return `
      <div style="padding: 15px 15px 15px 11px; border-bottom: 1px solid var(--border); ${bgClass} ${borderClass} display: flex; flex-direction: column; gap: 6px; transition: 0.2s;">
        <p style="margin: 0; color: var(--text-primary); font-size: 0.9rem; line-height: 1.4;">${n.mensaje}</p>
        <small style="color: var(--text-secondary); font-size: 0.75rem; font-weight: 600;">
          <i class="fa-regular fa-clock"></i> ${timeStr}
        </small>
      </div>
    `;
  }).join("");
}

// Lógica para abrir/cerrar el dropdown
function configurarBotonesHeader() {
  const btnNotif = document.getElementById("btn-notifications");
  const dropdown = document.getElementById("notif-dropdown");
  const btnClear = document.getElementById("btn-clear-notifs");
  
  if (btnNotif && dropdown && !btnNotif.dataset.listenerAttached) {
    btnNotif.dataset.listenerAttached = "true";
    
    // Al hacer clic en la campana
    btnNotif.addEventListener("click", (e) => {
      e.stopPropagation(); // Evita que se cierre instantáneamente
      const isVisible = dropdown.style.display === "flex";
      
      if (!isVisible) {
        // Abrir
        dropdown.style.display = "flex";
        renderizarNotificaciones();
        
        // Marcar todas como leídas
        const notifs = JSON.parse(localStorage.getItem("notificaciones") || "[]");
        const marcadas = notifs.map(n => ({...n, leida: true}));
        localStorage.setItem("notificaciones", JSON.stringify(marcadas));
        actualizarCampana(); // Apaga el puntito rojo
      } else {
        // Cerrar
        dropdown.style.display = "none";
      }
    });

    // Botón de limpiar todo
    if (btnClear) {
      btnClear.addEventListener("click", (e) => {
        e.stopPropagation();
        localStorage.removeItem("notificaciones");
        renderizarNotificaciones();
        actualizarCampana();
      });
    }

    // Cerrar si haces clic en cualquier otro lado de la pantalla
    document.addEventListener("click", (e) => {
      if (dropdown.style.display === "flex" && !dropdown.contains(e.target) && e.target !== btnNotif) {
        dropdown.style.display = "none";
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
  // await loadComponent("main-nav", "/components/bottom-nav.html");

  const sidebarCargado = await loadComponent("admin-sidebar", "/components/admin-sidebar.html");
  if (sidebarCargado) protegerSidebar();

  updateGlobalBadge();
  actualizarCampana();
});

window.addEventListener("cart-updated", updateGlobalBadge);