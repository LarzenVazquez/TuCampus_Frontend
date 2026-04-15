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
      // El Admin Maestro ve todo
      menuItems.innerHTML = `
        <li id="link-dashboard"><a href="/admin/index.html"><i class="fa-solid fa-chart-line"></i> Dashboard</a></li>
        <li id="link-users"><a href="/admin/usuarios.html"><i class="fa-solid fa-users"></i> Usuarios</a></li>
        <li id="link-products"><a href="/admin/productos.html"><i class="fa-solid fa-box"></i> Productos</a></li>
        <li id="link-verify"><a href="/admin/verificaciones.html"><i class="fa-solid fa-user-check"></i> Verificaciones</a></li>
        <li id="link-ia"><a href="/admin/ia-control.html"><i class="fa-solid fa-robot"></i> Control IA</a></li>
      `;
    } else if (rol === "A_C") {
      // El de Cocina ahora también ve Gestión de Menú (Productos)
      menuItems.innerHTML = `
        <li id="link-dashboard"><a href="/admin/index.html"><i class="fa-solid fa-utensils"></i> Cocina</a></li>
        <li id="link-products"><a href="/admin/menu.html"><i class="fa-solid fa-utensils"></i> Gestionar Menú</a></li>
      `;
    }
  },

  async loadAdminMasterData() {
    // Carga estadísticas de MySQL y MongoDB para el jefe
    await this.loadOperationalStats(); // Ventas, Pedidos, Stock
    await this.loadCommunityStats(); // Conteo de usuarios
    await this.loadKitchenOrders(); // Tabla de pedidos
  },

  async loadKitchenData() {
    // El de cocina solo necesita ver la tabla de pedidos
    const statsContainer = document.getElementById("admin-stats-container");
    if (statsContainer) statsContainer.style.display = "none";
    await this.loadKitchenOrders();
  },

  // --- MÉTODOS DE CARGA (Asegúrate de que existan en apiService) ---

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
