import { apiService } from "../../services/apiservices.js";
import { sessionManager } from "../../js/sessionManager.js";
import { toast } from "../toast.js";

export const adminController = {
  async init() {
    const user = sessionManager.getUser();
    if (!user) return;
    const rol = user.rol.trim();

    // 1. Configurar Visibilidad de Módulos
    this.renderSidebarByRole(rol);

    // 2. Cargar Datos según Rol
    try {
      if (rol === "A") {
        await this.loadAdminMasterData();
      } else if (rol === "A_C") {
        await this.loadKitchenData();
      }
    } catch (error) {
      console.error("Error en la carga inicial:", error);
    }
  },

  renderSidebarByRole(rol) {
    const menuItems = document.getElementById("admin-menu-items");
    if (!menuItems) return;

    if (rol === "A") {
      menuItems.innerHTML = `
        <li id="link-dashboard"><a href="/admin/index.html"><i class="fa-solid fa-chart-line"></i> Dashboard</a></li>
        <li id="link-users"><a href="/admin/usuarios.html"><i class="fa-solid fa-users"></i> Usuarios</a></li>
        <li id="link-products"><a href="/admin/productos.html"><i class="fa-solid fa-box"></i> Productos</a></li>
        <li id="link-verify"><a href="/admin/verificaciones.html"><i class="fa-solid fa-user-check"></i> Verificaciones</a></li>
        <li id="link-ia"><a href="/admin/ia-control.html"><i class="fa-solid fa-robot"></i> Control IA</a></li>
      `;
    } else {
      menuItems.innerHTML = `
        <li id="link-dashboard"><a href="/admin/index.html"><i class="fa-solid fa-utensils"></i> Cocina</a></li>
      `;
    }
  },

  async loadAdminMasterData() {
    await this.loadOperationalStats();
    await this.loadCommunityStats();
    await this.loadKitchenOrders();
    // Nuevo: Cargar Marketplace para el Admin Maestro
    await this.loadMarketplaceOverview();
  },

  async loadKitchenData() {
    const statsContainer = document.getElementById("admin-stats-container");
    if (statsContainer) statsContainer.style.display = "none";
    await this.loadKitchenOrders();
    // Nuevo: Cargar Gestión de IA para Cafetería
    await this.loadIAResults();
  },

  // --- NUEVOS MÉTODOS SOLICITADOS ---

  async loadMarketplaceOverview() {
    const container = document.getElementById("marketplace-admin-list");
    if (!container) return;
    try {
      const items = await apiService.market.getAll();
      container.innerHTML = items
        .map(
          (item) => `
        <div class="tc-card" style="margin-bottom:10px; padding:15px; display:flex; justify-content:space-between;">
          <span>${item.nombre} - <b>${item.estado}</b></span>
        </div>
      `,
        )
        .join("");
    } catch (e) {
      console.warn("Error marketplace");
    }
  },

  async loadIAResults() {
    const container = document.getElementById("ia-results-container");
    if (!container) return;
    try {
      const data = await apiService.ia.getResults();
      container.innerHTML = `
        <div style="display:flex; gap:10px; margin-bottom:15px;">
          <button onclick="adminController.trainIA()" class="tc-btn-main">Entrenar IA</button>
          <button onclick="adminController.resetIA()" class="tc-btn-main" style="background:var(--error)">Reiniciar IA</button>
        </div>
        <pre style="font-size:12px; color:var(--text-secondary)">${JSON.stringify(data.sugerencias, null, 2)}</pre>
      `;
    } catch (e) {
      console.warn("Error IA");
    }
  },

  async trainIA() {
    try {
      await apiService.ia.train();
      toast.success("IA Entrenada");
      this.loadIAResults();
    } catch (e) {
      toast.error("Error al entrenar");
    }
  },

  async resetIA() {
    try {
      await apiService.ia.reset();
      toast.success("IA Reiniciada");
      this.loadIAResults();
    } catch (e) {
      toast.error("Error al reiniciar");
    }
  },

  // --- MÉTODOS ORIGINALES (SIN TOCAR) ---

  async loadOperationalStats() {
    try {
      const stats = await apiService.orders.getGlobalStats();
      document.getElementById("stat-sales").textContent =
        `$${(stats.ingresosTotales || 0).toFixed(2)}`;
      document.getElementById("stat-orders").textContent =
        stats.pedidosHoy || 0;
      document.getElementById("stat-stock").textContent =
        `${stats.stockBajo || 0} Items`;
    } catch (e) {
      console.warn("Error en stats");
    }
  },

  async loadCommunityStats() {
    try {
      const stats = await apiService.admin.getStats();
      document.getElementById("stat-users").textContent =
        stats.usuariosTotal || 0;
    } catch (e) {
      console.warn("Error en MySQL stats");
    }
  },

  async loadKitchenOrders() {
    const tbody = document.querySelector("#kitchen-table tbody");
    if (!tbody) return;
    try {
      const orders = await apiService.orders.getKitchenOrders();
      tbody.innerHTML = orders
        .map(
          (o) => `
        <tr>
          <td>#${o._id.slice(-4).toUpperCase()}</td>
          <td>${o.items.map((i) => i.nombre).join(", ")}</td>
          <td><span class="badge">PAGADO</span></td>
          <td>${new Date(o.fecha).toLocaleTimeString()}</td>
          <td>$${o.total.toFixed(2)}</td>
          <td><button onclick="adminController.completeOrder('${o._id}')">Listo</button></td>
        </tr>
      `,
        )
        .join("");
    } catch (e) {
      tbody.innerHTML = "<tr><td colspan='6'>Error</td></tr>";
    }
  },

  async completeOrder(id) {
    try {
      await apiService.orders.markAsReady(id);
      toast.success("Pedido listo");
      this.init();
    } catch (e) {
      toast.error("Error");
    }
  },
};

window.adminController = adminController;
