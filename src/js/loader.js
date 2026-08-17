import { socket } from "../services/socketService.js";
import { toast } from "../js/toast.js";
import { apiService } from "../services/apiservices.js";
import { sessionManager } from "../js/sessionManager.js";
import { confirmDialog } from "../js/confirmDialog.js";

// --- 🚀 1. RECONEXIÓN SEGURA DEL SOCKET ---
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
    console.log(
      "📡 Pidiendo al backend unirme a la sala del usuario:",
      user.id,
    );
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

  // ✅ CORRECCIÓN: Ahora usa guardarNotificacionLocal
  guardarNotificacionLocal(
    "🍔 " +
      (data.mensaje || "Tu pedido de la cafetería está listo para recoger."),
  );
});

// B. Cuando llega un mensaje del chat (Marketplace)
socket.on("receive_message", (data) => {
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  if (data.senderId !== user.id) {
    toast.info("💬 Nuevo mensaje en el Marketplace");
    reproducirSonido();

    // ✅ CORRECCIÓN: Ahora usa guardarNotificacionLocal
    guardarNotificacionLocal("💬 Tienes un nuevo mensaje sobre un producto.");
  }
});

// --- 🔊 3. REPRODUCTOR DE SONIDO ANTIBLOQUEO ---
function reproducirSonido() {
  try {
    const audio = new Audio("/assets/sounds/bell.mp3");
    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise.catch((error) => {
        console.warn(
          "Navegador bloqueó el sonido. El usuario debe hacer clic en la página antes de escuchar alertas automáticas.",
        );
      });
    }
  } catch (e) {
    console.error("Error al reproducir audio");
  }
}

// --- 📩 4. SISTEMA DE NOTIFICACIONES CON BASE DE DATOS ---

let misNotificaciones = [];

async function cargarNotificacionesDelServidor() {
  try {
    const { data } = await apiService.notifications.get();
    misNotificaciones = data;
    actualizarCampana();
  } catch (error) {
    console.error("Error cargando notificaciones", error);
  }
}

function guardarNotificacionLocal(mensaje) {
  misNotificaciones.unshift({ mensaje, fecha: new Date(), leida: 0 });
  actualizarCampana();

  const dropdown = document.getElementById("notif-dropdown");
  if (dropdown && dropdown.style.display === "flex") {
    renderizarNotificaciones();
  }
}

function actualizarCampana() {
  const noLeidas = misNotificaciones.filter(
    (n) => n.leida === 0 || n.leida === false,
  ).length;

  const badge = document.getElementById("notif-badge");
  if (badge) {
    if (noLeidas > 0) {
      badge.textContent = noLeidas > 99 ? "99+" : noLeidas;
      badge.style.display = "flex";
      badge.style.transform = "scale(1.2)";
      setTimeout(() => (badge.style.transform = "scale(1)"), 200);
    } else {
      badge.style.display = "none";
    }
  }
}

function renderizarNotificaciones() {
  const notifList = document.getElementById("notif-list");
  if (!notifList) return;

  if (misNotificaciones.length === 0) {
    notifList.innerHTML = `
      <div style="padding: 40px 20px; text-align: center; color: var(--text-secondary);">
        <i class="fa-solid fa-bell-slash" style="font-size: 2rem; opacity: 0.3; margin-bottom: 15px;"></i>
        <p style="margin: 0; font-size: 0.9rem;">No tienes notificaciones</p>
      </div>`;
    return;
  }

  notifList.innerHTML = misNotificaciones
    .map((n) => {
      const date = new Date(n.fecha);
      const timeStr = date.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
      const isUnread = n.leida === 0 || n.leida === false;

      const borderClass = isUnread
        ? "border-left: 4px solid var(--accent);"
        : "border-left: 4px solid transparent;";
      const textOpacity = isUnread ? "1" : "0.7";

      return `
      <div style="padding: 15px 15px 15px 11px; border-bottom: 1px solid var(--border); background: transparent; ${borderClass} display: flex; flex-direction: column; gap: 6px; transition: 0.2s;">
        <p style="margin: 0; color: var(--text-primary); font-size: 0.9rem; line-height: 1.4; opacity: ${textOpacity};">${n.mensaje}</p>
        <small style="color: var(--text-secondary); font-size: 0.75rem; font-weight: 600;">
          <i class="fa-regular fa-clock"></i> ${timeStr}
        </small>
      </div>
    `;
    })
    .join("");
}

function configurarBotonesHeader() {
  const btnNotif = document.getElementById("btn-notifications");
  const dropdown = document.getElementById("notif-dropdown");

  if (btnNotif && dropdown && !btnNotif.dataset.listenerAttached) {
    btnNotif.dataset.listenerAttached = "true";

    btnNotif.addEventListener("click", async (e) => {
      e.stopPropagation();
      const isVisible = dropdown.style.display === "flex";

      if (!isVisible) {
        dropdown.style.display = "flex";
        renderizarNotificaciones();

        const hayNoLeidas = misNotificaciones.some(
          (n) => n.leida === 0 || n.leida === false,
        );
        if (hayNoLeidas) {
          try {
            await apiService.notifications.markAsRead();
            misNotificaciones = misNotificaciones.map((n) => ({
              ...n,
              leida: 1,
            }));
            actualizarCampana();
          } catch (err) {
            console.error("Error al marcar como leídas", err);
          }
        }
      } else {
        dropdown.style.display = "none";
      }
    });

    document.addEventListener("click", (e) => {
      if (
        dropdown.style.display === "flex" &&
        !dropdown.contains(e.target) &&
        e.target !== btnNotif
      ) {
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

    window.dispatchEvent(
      new CustomEvent("component-loaded", { detail: elementId }),
    );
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

  console.log("🛡️ Protegiendo Sidebar para rol:", rol);

  // Mapeamos todos los IDs que existen en tu componente sidebar
  const ui = {
    dashboard: document.getElementById("link-dashboard"),
    kds: document.getElementById("link-kds"),
    menu: document.getElementById("link-menu"),
    market: document.getElementById("link-market"),
    users: document.getElementById("link-users"),
    logs: document.getElementById("link-logs"),
  };

  if (rol === "A_C") {
    // ROL COCINA: No ve Marketplace, Usuarios ni Bitácora (auditoría es
    // solo del admin maestro)
    if (ui.market) ui.market.remove();
    if (ui.users) ui.users.remove();
    if (ui.logs) ui.logs.remove();
  } else if (rol === "A") {
    // ROL MAESTRO: No ve Monitor de Cocina ni Gestión de Menú operativo
    if (ui.kds) ui.kds.remove();
    if (ui.menu) ui.menu.remove();
  } else {
    // Salvaguarda: cualquier rol que no sea A ni A_C (no debería llegar
    // aquí porque loadComponent/guard.js ya filtran, pero por si acaso)
    // tampoco ve la bitácora.
    if (ui.logs) ui.logs.remove();
  }

  // --- GESTIÓN DE LINK ACTIVO ---
  const currentPath = window.location.pathname;
  document.querySelectorAll(".admin-nav-link").forEach((link) => {
    const href = link.getAttribute("href");
    if (href && (currentPath === href || currentPath.includes(href))) {
      link.classList.add("active");
    }
  });

  // --- LOGOUT ---
  // OJO: admin-sidebar.html trae su propio <script type="module"> con la
  // lógica de logout, pero ese componente se inyecta con innerHTML más
  // abajo (loadComponent) y los navegadores NUNCA ejecutan un <script>
  // insertado así — por eso el botón se veía pero no hacía nada. La
  // conexión real tiene que vivir aquí, en un script que sí se ejecuta.
  const logoutBtn = document.getElementById("admin-logout-btn");
  if (logoutBtn && !logoutBtn.dataset.listenerAttached) {
    logoutBtn.dataset.listenerAttached = "true";
    logoutBtn.addEventListener("click", async (e) => {
      e.preventDefault();
      const ok = await confirmDialog({
        title: "Cerrar sesión",
        message: "¿Seguro que quieres cerrar sesión?",
        confirmText: "Cerrar sesión",
        danger: true,
      });
      if (ok) {
        await sessionManager.logout();
      }
    });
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

document.addEventListener("DOMContentLoaded", async () => {
  await loadComponent("main-header", "/components/header.html");
  await loadComponent("main-nav", "/components/bottom-nav.html");

  const sidebarCargado = await loadComponent(
    "admin-sidebar",
    "/components/admin-sidebar.html",
  );
  if (sidebarCargado) protegerSidebar();

  updateGlobalBadge();

  // ✅ CORRECCIÓN FINAL: ¡Aquí llamamos a la Base de Datos al iniciar!
  await cargarNotificacionesDelServidor();
});

window.addEventListener("cart-updated", updateGlobalBadge);
